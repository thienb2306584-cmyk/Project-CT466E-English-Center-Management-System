const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllLopHoc = async (req, res, next) => {
  try {
    const { keyword, khoa_hoc_id, trang_thai } = req.query;
    const values = [];
    // Mặc định ẩn các lớp đã hủy (xóa mềm)
    const conditions = ["lh.trang_thai != 'Đã hủy'"];

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`lh.ten_lop ILIKE $${values.length}`);
    }
    if (khoa_hoc_id && String(khoa_hoc_id).trim() !== '') {
      values.push(String(khoa_hoc_id).trim());
      conditions.push(`lh.khoa_hoc_id = $${values.length}`);
    }
    if (trang_thai && String(trang_thai).trim() !== '') {
      values.push(String(trang_thai).trim());
      conditions.push(`lh.trang_thai = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        lh.*,
        kh.ten_khoa_hoc,
        kh.so_buoi,
        ph.ten_phong,
        nd.ho_ten AS ten_giang_vien,
        COUNT(gd.id) FILTER (WHERE gd.trang_thai = 'Đang học')::INT AS si_so_hien_tai
      FROM lop_hoc lh
      JOIN khoa_hoc kh ON lh.khoa_hoc_id = kh.id
      LEFT JOIN phong_hoc ph ON lh.phong_hoc_id = ph.id
      LEFT JOIN nhan_vien nv ON lh.giang_vien_id = nv.id
      LEFT JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
      LEFT JOIN ghi_danh gd ON gd.lop_hoc_id = lh.id
      ${whereClause}
      GROUP BY lh.id, kh.ten_khoa_hoc, kh.so_buoi, ph.ten_phong, nd.ho_ten
      ORDER BY lh.id DESC
    `;
    const result = await pool.query(query, values);
    return ok(res, result.rows, 'Lấy danh sách lớp học thành công.');
  } catch (error) {
    next(error);
  }
};

const getLopHocById = async (req, res, next) => {
  try {
    const lopHocId = req.params.id?.trim();
    if (!lopHocId) {
      return fail(res, 'ID lớp học không hợp lệ.', 400);
    }

    const lopRes = await pool.query(
      `SELECT lh.*, kh.ten_khoa_hoc, ph.ten_phong, nd.ho_ten AS ten_giang_vien
       FROM lop_hoc lh
       JOIN khoa_hoc kh ON lh.khoa_hoc_id = kh.id
       LEFT JOIN phong_hoc ph ON lh.phong_hoc_id = ph.id
       LEFT JOIN nhan_vien nv ON lh.giang_vien_id = nv.id
       LEFT JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       WHERE lh.id = $1 AND lh.trang_thai != 'Đã hủy'`,
      [lopHocId]
    );

    if (lopRes.rows.length === 0) {
      return fail(res, 'Không tìm thấy lớp học.', 404);
    }

    const buoiRes = await pool.query(
      `SELECT bh.*, nd.ho_ten AS ten_giang_vien
       FROM buoi_hoc bh
       LEFT JOIN nhan_vien nv ON bh.giang_vien_id = nv.id
       LEFT JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       WHERE bh.lop_hoc_id = $1
       ORDER BY bh.ngay_hoc ASC, bh.id ASC`,
      [lopHocId]
    );

    return ok(
      res,
      { ...lopRes.rows[0], danh_sach_buoi_hoc: buoiRes.rows },
      'Lấy chi tiết lớp học thành công.'
    );
  } catch (error) {
    next(error);
  }
};

const createLopHoc = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      khoa_hoc_id, phong_hoc_id, giang_vien_id,
      ten_lop, si_so_toi_thieu, si_so_toi_da,
      ngay_bat_dau, ngay_ket_thuc, duong_dan_lop,
      thu_trong_tuan, ca_hoc,
    } = req.body;

    if (!khoa_hoc_id || String(khoa_hoc_id).trim() === '' || !ten_lop || !si_so_toi_da || !ngay_bat_dau) {
      return fail(res, 'Vui lòng nhập đủ khóa học, tên lớp, sĩ số tối đa và ngày bắt đầu.', 400);
    }

    const khoaHocId = String(khoa_hoc_id).trim();
    const phongHocId = phong_hoc_id && String(phong_hoc_id).trim() !== '' ? String(phong_hoc_id).trim() : null;
    const giangVienId = giang_vien_id && String(giang_vien_id).trim() !== '' ? String(giang_vien_id).trim() : null;

    const minStudents = si_so_toi_thieu ? Number(si_so_toi_thieu) : 1;
    const maxStudents = Number(si_so_toi_da);
    if (minStudents <= 0 || maxStudents < minStudents) {
      return fail(res, 'Sĩ số tối đa phải lớn hơn hoặc bằng sĩ số tối thiểu (và > 0).', 400);
    }

    // 1. Kiểm tra khóa học tồn tại và đang hoạt động
    const khRes = await client.query(
      "SELECT so_buoi FROM khoa_hoc WHERE id = $1 AND trang_thai = 'Hoạt động'",
      [khoaHocId]
    );
    if (khRes.rows.length === 0) {
      return fail(res, 'Khóa học không tồn tại hoặc đã ngừng hoạt động.', 400);
    }
    const soBuoi = khRes.rows[0].so_buoi;

    // 2. Kiểm tra phòng học (nếu có chọn)
    if (phongHocId) {
      const phRes = await client.query(
        "SELECT id FROM phong_hoc WHERE id = $1 AND trang_thai = 'Hoạt động'",
        [phongHocId]
      );
      if (phRes.rows.length === 0) {
        return fail(res, 'Phòng học không tồn tại hoặc đã ngừng hoạt động.', 400);
      }
    }

    // 3. Kiểm tra giảng viên (nếu có chọn)
    if (giangVienId) {
      const gvRes = await client.query(
        "SELECT id FROM nhan_vien WHERE id = $1 AND trang_thai = 'Đang làm việc'",
        [giangVienId]
      );
      if (gvRes.rows.length === 0) {
        return fail(res, 'Giảng viên không tồn tại hoặc đã nghỉ việc.', 400);
      }
    }

    const validDays = Array.isArray(thu_trong_tuan)
      ? thu_trong_tuan.map(Number).filter((d) => d >= 2 && d <= 8)
      : [];

    const generatedDates = [];
    if (validDays.length > 0) {
      if (!ca_hoc || ca_hoc.trim() === '') {
        return fail(res, 'Vui lòng nhập ca học (ví dụ: 18:00 - 19:30) để sinh lịch.', 400);
      }
      const [y, m, d] = ngay_bat_dau.split('-').map(Number);
      const cursor = new Date(Date.UTC(y, m - 1, d));
      let safetyCount = 0;

      while (generatedDates.length < soBuoi && safetyCount < 730) {
        const thuVN = cursor.getUTCDay() === 0 ? 8 : cursor.getUTCDay() + 1;
        if (validDays.includes(thuVN)) {
          generatedDates.push(cursor.toISOString().slice(0, 10));
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        safetyCount++;
      }
    }

    const finalEndDate =
      ngay_ket_thuc ||
      (generatedDates.length > 0 ? generatedDates[generatedDates.length - 1] : ngay_bat_dau);

    if (finalEndDate < ngay_bat_dau) {
      return fail(res, 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.', 400);
    }

    await client.query('BEGIN');

    const lopRes = await client.query(
      `INSERT INTO lop_hoc (
        khoa_hoc_id, phong_hoc_id, giang_vien_id, ten_lop,
        lich_hoc_tuan, ca_hoc_mac_dinh,
        si_so_toi_thieu, si_so_toi_da, ngay_bat_dau, ngay_ket_thuc, duong_dan_lop
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        khoaHocId,
        phongHocId,
        giangVienId,
        ten_lop.trim(),
        validDays.length > 0 ? validDays.join(',') : null,
        ca_hoc?.trim() || null,
        minStudents,
        maxStudents,
        ngay_bat_dau,
        finalEndDate,
        duong_dan_lop?.trim() || null,
      ]
    );
    const lopHoc = lopRes.rows[0];

    for (const ngayHoc of generatedDates) {
      await client.query(
        `INSERT INTO buoi_hoc (lop_hoc_id, giang_vien_id, ngay_hoc, ca_hoc)
         VALUES ($1, $2, $3, $4)`,
        [lopHoc.id, lopHoc.giang_vien_id, ngayHoc, ca_hoc.trim()]
      );
    }

    await client.query('COMMIT');
    return ok(
      res,
      { ...lopHoc, so_buoi_da_tao: generatedDates.length },
      'Tạo lớp học và lịch học thành công.',
      201
    );
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const updateLopHoc = async (req, res, next) => {
  try {
    const lopHocId = req.params.id?.trim();
    if (!lopHocId) {
      return fail(res, 'ID lớp học không hợp lệ.', 400);
    }

    const {
      phong_hoc_id, giang_vien_id, ten_lop,
      si_so_toi_thieu, si_so_toi_da, trang_thai, duong_dan_lop,
    } = req.body;

    const phongHocId = phong_hoc_id !== undefined && phong_hoc_id !== null && String(phong_hoc_id).trim() !== ''
      ? String(phong_hoc_id).trim()
      : null;
    const giangVienId = giang_vien_id !== undefined && giang_vien_id !== null && String(giang_vien_id).trim() !== ''
      ? String(giang_vien_id).trim()
      : null;

    if (phongHocId) {
      const phRes = await pool.query(
        "SELECT id FROM phong_hoc WHERE id = $1 AND trang_thai = 'Hoạt động'",
        [phongHocId]
      );
      if (phRes.rows.length === 0) {
        return fail(res, 'Phòng học không tồn tại hoặc đã ngừng hoạt động.', 400);
      }
    }

    if (giangVienId) {
      const gvRes = await pool.query(
        "SELECT id FROM nhan_vien WHERE id = $1 AND trang_thai = 'Đang làm việc'",
        [giangVienId]
      );
      if (gvRes.rows.length === 0) {
        return fail(res, 'Giảng viên không tồn tại hoặc đã nghỉ việc.', 400);
      }
    }

    const result = await pool.query(
      `UPDATE lop_hoc
       SET phong_hoc_id = COALESCE($1, phong_hoc_id),
           giang_vien_id = COALESCE($2, giang_vien_id),
           ten_lop = COALESCE($3, ten_lop),
           si_so_toi_thieu = COALESCE($4, si_so_toi_thieu),
           si_so_toi_da = COALESCE($5, si_so_toi_da),
           trang_thai = COALESCE($6, trang_thai),
           duong_dan_lop = COALESCE($7, duong_dan_lop)
       WHERE id = $8
       RETURNING *`,
      [
        phongHocId,
        giangVienId,
        ten_lop?.trim() || null,
        si_so_toi_thieu !== undefined && si_so_toi_thieu !== null ? Number(si_so_toi_thieu) : null,
        si_so_toi_da !== undefined && si_so_toi_da !== null ? Number(si_so_toi_da) : null,
        trang_thai?.trim() || null,
        duong_dan_lop?.trim() || null,
        lopHocId,
      ]
    );

    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy lớp học.', 404);
    }

    return ok(res, result.rows[0], 'Cập nhật lớp học thành công.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllLopHoc, getLopHocById, createLopHoc, updateLopHoc };