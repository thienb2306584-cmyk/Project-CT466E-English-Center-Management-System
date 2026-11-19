const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const toNullableNumber = (val) => {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
};

const getAllKhoaHoc = async (req, res, next) => {
  try {
    const { lo_trinh_id, keyword } = req.query;
    const conditions = ["kh.trang_thai = 'Hoạt động'", "lt.trang_thai = 'Hoạt động'"];
    const values = [];

    if (lo_trinh_id && String(lo_trinh_id).trim() !== '') {
      values.push(String(lo_trinh_id).trim());
      conditions.push(`kh.lo_trinh_id = $${values.length}`);
    }

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`kh.ten_khoa_hoc ILIKE $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT kh.*, lt.ten_lo_trinh
       FROM khoa_hoc kh
       JOIN lo_trinh lt ON kh.lo_trinh_id = lt.id
       ${whereClause}
       ORDER BY kh.lo_trinh_id ASC, kh.thu_tu ASC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách khóa học thành công.');
  } catch (error) {
    next(error);
  }
};

const createKhoaHoc = async (req, res, next) => {
  try {
    const {
      lo_trinh_id, ten_khoa_hoc, thu_tu,
      so_buoi, so_buoi_tuan, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den,
    } = req.body;

    if (!lo_trinh_id || String(lo_trinh_id).trim() === '' || !ten_khoa_hoc || ten_khoa_hoc.trim() === '') {
      return fail(res, 'Vui lòng chọn lộ trình và nhập tên khóa học.', 400);
    }

    const loTrinhId = String(lo_trinh_id).trim();
    const checkLoTrinh = await pool.query(
      "SELECT id FROM lo_trinh WHERE id = $1 AND trang_thai = 'Hoạt động'",
      [loTrinhId]
    );
    if (checkLoTrinh.rows.length === 0) {
      return fail(res, 'Lộ trình không tồn tại hoặc đã ngừng hoạt động.', 400);
    }

    const thuTuNum = toNullableNumber(thu_tu) ?? 1;
    const soBuoiNum = toNullableNumber(so_buoi) ?? 1;
    const soBuoiTrongTuanNum = toNullableNumber(so_buoi_tuan) ?? 3;
    const hocPhiNum = toNullableNumber(hoc_phi_mac_dinh) ?? 0;
    const diemTu = toNullableNumber(diem_dau_vao_tu) ?? 0;
    const diemDen = toNullableNumber(diem_dau_vao_den);

    if (soBuoiNum <= 0) {
      return fail(res, 'Số buổi học phải lớn hơn 0.', 400);
    }
    if (soBuoiTrongTuanNum < 1 || soBuoiTrongTuanNum > 7) {
      return fail(res, 'Số buổi mỗi tuần phải từ 1 đến 7 buổi.', 400);
    }
    if (hocPhiNum < 0) {
      return fail(res, 'Học phí không được âm.', 400);
    }
    if (diemTu < 0 || (diemDen !== null && diemDen < diemTu)) {
      return fail(res, 'Khoảng điểm đầu vào không hợp lệ (Điểm đến phải >= Điểm từ).', 400);
    }

    const result = await pool.query(
      `INSERT INTO khoa_hoc (lo_trinh_id, ten_khoa_hoc, thu_tu, so_buoi, so_buoi_tuan, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [loTrinhId, ten_khoa_hoc.trim(), thuTuNum, soBuoiNum, soBuoiTrongTuanNum, hocPhiNum, diemTu, diemDen]
    );
    return ok(res, result.rows[0], 'Thêm khóa học thành công.', 201);
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Thứ tự khóa học này đã tồn tại trong lộ trình.', 400);
    }
    next(error);
  }
};

const updateKhoaHoc = async (req, res, next) => {
  try {
    const khoaHocId = req.params.id?.trim();
    if (!khoaHocId) {
      return fail(res, 'Mã khóa học không hợp lệ.', 400);
    }

    const {
      lo_trinh_id, ten_khoa_hoc, thu_tu,
      so_buoi, so_buoi_tuan, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den, trang_thai,
    } = req.body;

    // if (!lo_trinh_id || String(lo_trinh_id).trim() === '' || !ten_khoa_hoc || ten_khoa_hoc.trim() === '') {
    //   return fail(res, 'Vui lòng chọn lộ trình và nhập tên khóa học.', 400);
    // }

    const diemTu = toNullableNumber(diem_dau_vao_tu);
    const diemDen = toNullableNumber(diem_dau_vao_den);

    if (diemTu !== null && diemDen !== null && diemDen < diemTu) {
      return fail(res, 'Điểm đầu vào đến phải lớn hơn hoặc bằng điểm đầu vào từ.', 400);
    }

    const result = await pool.query(
      `UPDATE khoa_hoc
       SET lo_trinh_id = COALESCE($1, lo_trinh_id),
           ten_khoa_hoc = COALESCE($2, ten_khoa_hoc),
           thu_tu = COALESCE($3, thu_tu),
           so_buoi = COALESCE($4, so_buoi),
           so_buoi_tuan = COALESCE($5, so_buoi_tuan),
           hoc_phi_mac_dinh = COALESCE($6, hoc_phi_mac_dinh),
           diem_dau_vao_tu = COALESCE($7, diem_dau_vao_tu),
           diem_dau_vao_den = COALESCE($8, diem_dau_vao_den),
           trang_thai = COALESCE($9, trang_thai)
       WHERE id = $10
       RETURNING *`,
      [
        lo_trinh_id?.trim(),
        ten_khoa_hoc?.trim(),
        toNullableNumber(thu_tu),
        toNullableNumber(so_buoi),
        toNullableNumber(so_buoi_tuan),
        toNullableNumber(hoc_phi_mac_dinh),
        diemTu,
        diemDen,
        trang_thai?.trim() || null,
        khoaHocId,
      ]
    );

    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy khóa học.', 404);
    }
    return ok(res, result.rows[0], 'Cập nhật khóa học thành công.');
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Thứ tự khóa học này đã tồn tại trong lộ trình.', 400);
    }
    next(error);
  }
};


module.exports = { getAllKhoaHoc, createKhoaHoc, updateKhoaHoc };