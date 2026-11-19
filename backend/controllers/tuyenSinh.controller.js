const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getNhanVienIdFromUser = async (clientOrPool, user) => {
  if (!user?.id) return null;
  const res = await clientOrPool.query(
    `SELECT nv.id
     FROM nhan_vien nv
     JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
     WHERE nd.tai_khoan_id = $1 OR nd.id = $1
     LIMIT 1`,
    [user.id]
  );
  return res.rows.length > 0 ? res.rows[0].id : null;
};

// Gợi ý lộ trình / khóa học bắt đầu dựa trên điểm thi thử 4 kỹ năng
// const deXuatKhoaHocTheoDiem = async (req, res, next) => {
//   try {
//     const scores = [req.query.diem_nghe, req.query.diem_noi, req.query.diem_doc, req.query.diem_viet]
//       .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
//       .map(Number)
//       .filter((n) => !Number.isNaN(n) && n >= 0);

//     if (scores.length === 0) {
//       return fail(res, 'Vui lòng nhập ít nhất 1 điểm kỹ năng để hệ thống đề xuất.', 400);
//     }

//     const avgRaw = scores.reduce((a, b) => a + b, 0) / scores.length;
//     const diemTrungBinh = Math.round(avgRaw * 2) / 2;

//     const result = await pool.query(
//       `SELECT 
//          kh.id AS khoa_hoc_id,
//          kh.ten_khoa_hoc,
//          kh.thu_tu,
//          kh.so_buoi,
//          kh.hoc_phi_mac_dinh,
//          kh.diem_dau_vao_tu,
//          kh.diem_dau_vao_den,
//          lt.id AS lo_trinh_id,
//          lt.ten_lo_trinh,
//          (
//            SELECT COALESCE(SUM(kh2.hoc_phi_mac_dinh), 0)
//            FROM khoa_hoc kh2
//            WHERE kh2.lo_trinh_id = lt.id AND kh2.thu_tu >= kh.thu_tu AND kh2.trang_thai = 'Hoạt động'
//          ) AS tong_hoc_phi_du_kien
//        FROM khoa_hoc kh
//        JOIN lo_trinh lt ON kh.lo_trinh_id = lt.id
//        WHERE kh.trang_thai = 'Hoạt động'
//          AND lt.trang_thai = 'Hoạt động'
//          AND $1 >= COALESCE(kh.diem_dau_vao_tu, 0)
//          AND ($1 <= kh.diem_dau_vao_den OR kh.diem_dau_vao_den IS NULL)
//        ORDER BY lt.id ASC, kh.thu_tu ASC`,
//       [diemTrungBinh]
//     );

//     return ok(
//       res,
//       { diem_trung_binh: diemTrungBinh, khoa_hoc_de_xuat: result.rows },
//       'Đề xuất lộ trình học phù hợp thành công.'
//     );
//   } catch (error) {
//     next(error);
//   }
// };

const getAllDangKyLoTrinh = async (req, res, next) => {
  try {
    const { keyword, trang_thai, chua_dong_hoc_phi } = req.query;
    const values = [];
    const conditions = [];

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.id ILIKE $${values.length} OR dk.id ILIKE $${values.length})`);
    }
    if (trang_thai && String(trang_thai).trim() !== '') {
      values.push(String(trang_thai).trim());
      conditions.push(`dk.trang_thai = $${values.length}`);
    }
    if (chua_dong_hoc_phi === 'true') {
      conditions.push(`dk.ngay_xac_nhan_dong_du IS NULL`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT 
        dk.*,
        (dk.ngay_xac_nhan_dong_du IS NOT NULL) AS da_dong_hoc_phi,
        hv.id AS ma_hoc_vien,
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

    const hvId = hoc_vien_id ? String(hoc_vien_id).trim() : '';
    const khId = khoa_bat_dau_id ? String(khoa_bat_dau_id).trim() : '';

    if (!hvId || !khId) {
      return fail(res, 'Vui lòng chọn học viên và khóa học bắt đầu.', 400);
    }

    // 1. Kiểm tra học viên tồn tại và chưa nghỉ học
    const hvRes = await client.query(
      "SELECT id, trang_thai FROM hoc_vien WHERE id = $1",
      [hvId]
    );
    if (hvRes.rows.length === 0) {
      return fail(res, 'Học viên không tồn tại.', 404);
    }
    if (hvRes.rows[0].trang_thai === 'Nghỉ học') {
      return fail(res, 'Học viên đã ngừng hoạt động.', 400);
    }

    // 2. Kiểm tra khóa học bắt đầu còn hoạt động
    const khRes = await client.query(
      "SELECT id, lo_trinh_id, thu_tu FROM khoa_hoc WHERE id = $1 AND trang_thai = 'Hoạt động'",
      [khId]
    );
    if (khRes.rows.length === 0) {
      return fail(res, 'Khóa học bắt đầu không tồn tại hoặc đã ngừng hoạt động.', 404);
    }
    const { lo_trinh_id, thu_tu } = khRes.rows[0];

    let finalTongHocPhi = tong_hoc_phi !== undefined && tong_hoc_phi !== '' ? Number(tong_hoc_phi) : null;
    if (finalTongHocPhi === null) {
      const feeRes = await client.query(
        `SELECT COALESCE(SUM(hoc_phi_mac_dinh), 0) AS tong
         FROM khoa_hoc
         WHERE lo_trinh_id = $1 AND thu_tu >= $2 AND trang_thai = 'Hoạt động'`,
        [lo_trinh_id, thu_tu]
      );
      finalTongHocPhi = Number(feeRes.rows[0].tong);
    }
    // Kiểm tra xem học viên đã có hồ sơ đăng ký cho lộ trình này mà chưa đóng đủ học phí hoặc đang hiệu lực chưa
    const dupRes = await client.query(
      `SELECT dk.id, dk.ngay_xac_nhan_dong_du, dk.trang_thai
       FROM dang_ky_lo_trinh dk
       JOIN khoa_hoc kh ON dk.khoa_bat_dau_id = kh.id
       WHERE dk.hoc_vien_id = $1
         AND kh.lo_trinh_id = $2
         AND (
           dk.ngay_xac_nhan_dong_du IS NULL
           OR dk.trang_thai IN ('Chờ xếp lớp', 'Đang học')
         )
       LIMIT 1`,
      [hvId, lo_trinh_id]
    );

    if (dupRes.rows.length > 0) {
      return fail(
        res,
        `Học viên đã có hồ sơ đăng ký (${dupRes.rows[0].id}) cho lộ trình này chưa hoàn tất học phí hoặc đang hiệu lực.`,
        409
      );
    }
    await client.query('BEGIN');

    const nguoiNhapId = nguoi_nhap_id && String(nguoi_nhap_id).trim() !== ''
      ? String(nguoi_nhap_id).trim()
      : await getNhanVienIdFromUser(client, req.user);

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
          hvId,
          nguoiNhapId,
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
        hvId,
        khId,
        kiemTraId,
        ly_do_chon_khac?.trim() || null,
        finalTongHocPhi,
      ]
    );

    await client.query('COMMIT');
    return ok(
      res,
      dkRes.rows[0],
      'Đăng ký lộ trình thành công. Vui lòng hoàn tất đóng học phí để được cấp tài khoản và xếp lớp.',
      201
    );
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// Lấy danh sách học viên đã ghi danh (có thể lọc theo lop_hoc_id)
const getAllGhiDanh = async (req, res, next) => {
  try {
    const { lop_hoc_id } = req.query;
    const values = [];
    const conditions = [];

    if (lop_hoc_id && String(lop_hoc_id).trim() !== '') {
      values.push(String(lop_hoc_id).trim());
      conditions.push(`gd.lop_hoc_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT 
        gd.*,
        lh.ten_lop,
        kh.ten_khoa_hoc,
        hv.id AS ma_hoc_vien,
        nd.ho_ten, nd.so_dien_thoai, nd.email
       FROM ghi_danh gd
       JOIN lop_hoc lh ON gd.lop_hoc_id = lh.id
       JOIN khoa_hoc kh ON lh.khoa_hoc_id = kh.id
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY gd.id DESC`,
      values
    );
    return ok(res, result.rows, 'Lấy danh sách ghi danh thành công.');
  } catch (error) {
    next(error);
  }
};

const ghiDanhVaoLop = async (req, res, next) => {
  try {
    const { dang_ky_lo_trinh_id, lop_hoc_id } = req.body;
    const dkId = dang_ky_lo_trinh_id ? String(dang_ky_lo_trinh_id).trim() : '';
    const lhId = lop_hoc_id ? String(lop_hoc_id).trim() : '';

    if (!dkId || !lhId) {
      return fail(res, 'Vui lòng chọn hồ sơ đăng ký lộ trình và lớp học.', 400);
    }

    // 1. Kiểm tra hồ sơ đăng ký đã đóng học phí chưa
    const dkRes = await pool.query(
      `SELECT id, ngay_xac_nhan_dong_du, trang_thai 
       FROM dang_ky_lo_trinh WHERE id = $1`,
      [dkId]
    );
    if (dkRes.rows.length === 0) {
      return fail(res, 'Hồ sơ đăng ký lộ trình không tồn tại.', 404);
    }
    if (!dkRes.rows[0].ngay_xac_nhan_dong_du) {
      return fail(res, 'Học viên chưa đóng đủ học phí, không thể xếp lớp.', 400);
    }

    // 2. Kiểm tra lớp học còn hoạt động và còn chỗ trống
    const lopRes = await pool.query(
      `SELECT 
        lh.id, lh.si_so_toi_da, lh.trang_thai,
        COUNT(gd.id) FILTER (WHERE gd.trang_thai = 'Đang học')::INT AS si_so_hien_tai
       FROM lop_hoc lh
       LEFT JOIN ghi_danh gd ON gd.lop_hoc_id = lh.id
       WHERE lh.id = $1
       GROUP BY lh.id`,
      [lhId]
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
      [dkId, lhId]
    );

    return ok(res, result.rows[0], 'Ghi danh học viên vào lớp thành công.', 201);
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Học viên này đã được ghi danh vào lớp học này rồi.', 409);
    }
    next(error);
  }
};
const deXuatKhoaHocTheoDiem = async (req, res, next) => {
  try {
    const { lo_trinh_id, diem_nghe, diem_noi, diem_doc, diem_viet } = req.query;

    const scores = [diem_nghe, diem_noi, diem_doc, diem_viet]
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n >= 0);

    if (scores.length === 0) {
      return fail(res, 'Vui lòng nhập ít nhất 1 điểm kỹ năng để hệ thống đề xuất.', 400);
    }

    // Kiểm tra xem lộ trình thuộc thang TỔNG điểm (TOEIC) hay TRUNG BÌNH (IELTS / thang 10)
    let isSumScale = scores.some((n) => n > 10);
    if (lo_trinh_id && String(lo_trinh_id).trim() !== '') {
      const ltRes = await pool.query(`SELECT ten_lo_trinh FROM lo_trinh WHERE id = $1`, [
        String(lo_trinh_id).trim(),
      ]);
      if (ltRes.rows.length > 0 && /toeic/i.test(ltRes.rows[0].ten_lo_trinh)) {
        isSumScale = true;
      }
    }

    const tongDiem = scores.reduce((a, b) => a + b, 0);
    const diemQuyDoi = isSumScale
      ? tongDiem
      : Math.round((tongDiem / scores.length) * 2) / 2;

    const values = [diemQuyDoi];
    let filterLoTrinh = '';
    if (lo_trinh_id && String(lo_trinh_id).trim() !== '') {
      values.push(String(lo_trinh_id).trim());
      filterLoTrinh = `AND lt.id = $${values.length}`;
    }

    const result = await pool.query(
      `SELECT 
         kh.id AS khoa_hoc_id,
         kh.ten_khoa_hoc,
         kh.thu_tu,
         kh.so_buoi,
         kh.hoc_phi_mac_dinh,
         kh.diem_dau_vao_tu,
         kh.diem_dau_vao_den,
         lt.id AS lo_trinh_id,
         lt.ten_lo_trinh,
         (
           SELECT COALESCE(SUM(kh2.hoc_phi_mac_dinh), 0)
           FROM khoa_hoc kh2
           WHERE kh2.lo_trinh_id = lt.id AND kh2.thu_tu >= kh.thu_tu AND kh2.trang_thai = 'Hoạt động'
         ) AS tong_hoc_phi_du_kien
       FROM khoa_hoc kh
       JOIN lo_trinh lt ON kh.lo_trinh_id = lt.id
       WHERE kh.trang_thai = 'Hoạt động'
         AND lt.trang_thai = 'Hoạt động'
         ${filterLoTrinh}
         AND $1 >= COALESCE(kh.diem_dau_vao_tu, 0)
         AND ($1 <= kh.diem_dau_vao_den OR kh.diem_dau_vao_den IS NULL)
       ORDER BY lt.id ASC, kh.thu_tu ASC`,
      values
    );

    return ok(
      res,
      {
        diem_trung_binh: diemQuyDoi,
        cach_tinh: isSumScale ? 'Tổng điểm' : 'Trung bình cộng',
        khoa_hoc_de_xuat: result.rows,
      },
      'Đề xuất lộ trình học phù hợp thành công.'
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  deXuatKhoaHocTheoDiem,
  getAllDangKyLoTrinh,
  createDangKyLoTrinh,
  getAllGhiDanh,
  ghiDanhVaoLop
};