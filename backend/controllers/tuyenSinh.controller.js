const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllDangKyLoTrinh = async (req, res, next) => {
    try {
        const {keyword, trang_thai} = req.query;
        const values = [];
        const conditions = [];
        
        if (keyword && keyword.trim() !== '') {
            values.push(`%${keyword.trim()}%`);
            conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length})`);
        }
        if (trang_thai && String(trang_thai).trim() !== '') {
            values.push(String(trang_thai).trim());
            conditions.push(`dk.trang_thai = $${values.length}`);
        }
        const whereClause = conditions.length > 0? `WHERE ${conditions.join(' AND ')}`:'';
        const query = `
            SELECT 
            dk.*,
            hv.ma_hoc_vien,
            nd.ho_ten, nd.so_dien_thoai,
            kh.ten_khoa_hoc AS ten_khoa_bat_dau,
            lt.ten_lo_trinh,
            kt.diem_nghe, kt.diem_noi, kt.diem_doc, kt.diem_viet
            FROM dang_ky_lo_trinh dk
            JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
            JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
            JOIN khoa_hoc kh ON dk.khoa_bat_dau_id = kh.id
            JOIN lo_trinh lt ON kh.lo_trinh_id = lt.id
            LEFT JOIN kiem_tra_dau_vao kt ON dk.kiem_tra_dau_vao_id = kt.id
            ${whereClause}
            ORDER BY dk.id DESC
        `;
        const result = await pool.query(query, values);
        return ok(res, result.rows, 'Lấy danh sách đăng ký thành công');

    } catch (error) {
        next(error);
    }
};

const createDangKyLoTrinh = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      hoc_vien_id,
      khoa_bat_dau_id,
      ly_do_chon_khac,
      tong_hoc_phi,
      nguoi_nhap_id,
      ngay_kiem_tra,
      diem_nghe,
      diem_noi,
      diem_doc,
      diem_viet,
    } = req.body;

    if (!hoc_vien_id || !khoa_bat_dau_id) {
      return fail(res, 'Vui lòng chọn học viên và khóa học bắt đầu.', 400);
    }

    const khRes = await client.query(
      'SELECT id, lo_trinh_id, thu_tu FROM khoa_hoc WHERE id = $1',
      [Number(khoa_bat_dau_id)]
    );
    if (khRes.rows.length === 0) {
      return fail(res, 'Khóa học bắt đầu không tồn tại.', 404);
    }
    const { lo_trinh_id, thu_tu } = khRes.rows[0];

    let finalTongHocPhi = tong_hoc_phi !== undefined ? Number(tong_hoc_phi) : null;
    if (finalTongHocPhi === null) {
      const feeRes = await client.query(
        `SELECT COALESCE(SUM(hoc_phi_mac_dinh), 0) AS tong
         FROM khoa_hoc
         WHERE lo_trinh_id = $1 AND thu_tu >= $2`,
        [lo_trinh_id, thu_tu]
      );
      finalTongHocPhi = Number(feeRes.rows[0].tong);
    }

    await client.query('BEGIN');

    let kiemTraId = null;
    const hasTestScore = [diem_nghe, diem_noi, diem_doc, diem_viet].some(
      (d) => d !== undefined && d !== null && d !== ''
    );

    if (hasTestScore) {
      const ktRes = await client.query(
        `INSERT INTO kiem_tra_dau_vao (
          hoc_vien_id, nguoi_nhap_id, ngay_kiem_tra, diem_nghe, diem_noi, diem_doc, diem_viet
        )
        VALUES ($1, $2, COALESCE($3, CURRENT_DATE), $4, $5, $6, $7)
        RETURNING id`,
        [
          Number(hoc_vien_id),
          nguoi_nhap_id ? Number(nguoi_nhap_id) : null,
          ngay_kiem_tra || null,
          diem_nghe !== undefined && diem_nghe !== '' ? Number(diem_nghe) : null,
          diem_noi !== undefined && diem_noi !== '' ? Number(diem_noi) : null,
          diem_doc !== undefined && diem_doc !== '' ? Number(diem_doc) : null,
          diem_viet !== undefined && diem_viet !== '' ? Number(diem_viet) : null,
        ]
      );
      kiemTraId = ktRes.rows[0].id;
    }

    const dkRes = await client.query(
      `INSERT INTO dang_ky_lo_trinh (
        hoc_vien_id, khoa_bat_dau_id, kiem_tra_dau_vao_id, ly_do_chon_khac, tong_hoc_phi
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        Number(hoc_vien_id),
        Number(khoa_bat_dau_id),
        kiemTraId,
        ly_do_chon_khac?.trim() || null,
        finalTongHocPhi,
      ]
    );

    await client.query('COMMIT');
    return ok(res, dkRes.rows[0], 'Đăng ký lộ trình thành công.', 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const ghiDanhVaoLop = async (req, res, next) => {
  try {
    const { dang_ky_lo_trinh_id, lop_hoc_id } = req.body;

    if (!dang_ky_lo_trinh_id || !lop_hoc_id) {
      return fail(res, 'Vui lòng chọn hồ sơ đăng ký lộ trình và lớp học.', 400);
    }

    const lopRes = await pool.query(
      `SELECT 
        lh.id, lh.si_so_toi_da, lh.trang_thai,
        COUNT(gd.id) FILTER (WHERE gd.trang_thai = 'Đang học')::INT AS si_so_hien_tai
       FROM lop_hoc lh
       LEFT JOIN ghi_danh gd ON gd.lop_hoc_id = lh.id
       WHERE lh.id = $1
       GROUP BY lh.id`,
      [Number(lop_hoc_id)]
    );

    if (lopRes.rows.length === 0) {
      return fail(res, 'Lớp học không tồn tại.', 404);
    }

    const { si_so_toi_da, si_so_hien_tai, trang_thai } = lopRes.rows[0];
    if (trang_thai === 'Đã hủy' || trang_thai === 'Đã kết thúc') {
      return fail(res, `Không thể ghi danh vào lớp đang ở trạng thái "${trang_thai}".`, 400);
    }
    if (si_so_hien_tai >= si_so_toi_da) {
      return fail(res, 'Lớp học đã đạt sĩ số tối đa.', 400);
    }

    const result = await pool.query(
      `INSERT INTO ghi_danh (dang_ky_lo_trinh_id, lop_hoc_id)
       VALUES ($1, $2)
       RETURNING *`,
      [Number(dang_ky_lo_trinh_id), Number(lop_hoc_id)]
    );

    return ok(res, result.rows[0], 'Ghi danh học viên vào lớp thành công.', 201);
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Học viên này đã được ghi danh vào lớp học này rồi.', 409);
    }
    next(error);
  }
};

module.exports = { getAllDangKyLoTrinh, createDangKyLoTrinh, ghiDanhVaoLop };