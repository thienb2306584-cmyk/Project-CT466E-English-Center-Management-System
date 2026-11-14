const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllKhoaHoc = async (req, res, next) => {
  try {
    const { lo_trinh_id, keyword } = req.query;
    const conditions = [];
    const values = [];

    if (lo_trinh_id && String(lo_trinh_id).trim() !== '' && Number.isInteger(Number(lo_trinh_id))) {
      values.push(Number(lo_trinh_id));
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
      so_buoi, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den,
    } = req.body;

    if (!lo_trinh_id || !ten_khoa_hoc || ten_khoa_hoc.trim() === '') {
      return fail(res, 'Vui lòng chọn lộ trình và nhập tên khóa học.', 400);
    }

    const diemTu = diem_dau_vao_tu !== undefined && diem_dau_vao_tu !== '' ? Number(diem_dau_vao_tu) : 0;
    const diemDen = diem_dau_vao_den !== undefined && diem_dau_vao_den !== '' ? Number(diem_dau_vao_den) : null;

    if (diemDen !== null && diemDen < diemTu) {
      return fail(res, 'Điểm đầu vào đến phải lớn hơn hoặc bằng điểm đầu vào từ.', 400);
    }

    const result = await pool.query(
        `INSERT INTO khoa_hoc(lo_trinh_id, ten_khoa_hoc, thu_tu, so_buoi, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den)
        VALUES ($1, $2, $3, $4, $5, $6, $7) 
        RETURNING *`,
        [
          Number(lo_trinh_id),
          ten_khoa_hoc.trim(),
          thu_tu ? Number(thu_tu) : 1,
          so_buoi ? Number(so_buoi) : 1,
          hoc_phi_mac_dinh !== undefined ? Number(hoc_phi_mac_dinh) : 0,
          diemTu,
          diemDen,
        ]
    );
    return ok(res, result.rows[0], 'Thêm khoá học thành công', 201);
  } catch (error) {
    next(error);
  }
};


const updateKhoaHoc = async (req, res, next) => {
  try {
    const khoaHocId = Number(req.params.id);
    if (!Number.isInteger(khoaHocId) || khoaHocId <= 0) {
      return fail(res, 'ID khóa học không hợp lệ.', 400);
    }

    const {
      lo_trinh_id, ten_khoa_hoc, thu_tu,
      so_buoi, hoc_phi_mac_dinh, diem_dau_vao_tu, diem_dau_vao_den,
    } = req.body;

    const result = await pool.query(
      `UPDATE khoa_hoc
       SET lo_trinh_id = COALESCE($1, lo_trinh_id),
           ten_khoa_hoc = COALESCE($2, ten_khoa_hoc),
           thu_tu = COALESCE($3, thu_tu),
           so_buoi = COALESCE($4, so_buoi),
           hoc_phi_mac_dinh = COALESCE($5, hoc_phi_mac_dinh),
           diem_dau_vao_tu = COALESCE($6, diem_dau_vao_tu),
           diem_dau_vao_den = COALESCE($7, diem_dau_vao_den)
       WHERE id = $8
       RETURNING *`,
      [
        lo_trinh_id !== undefined ? Number(lo_trinh_id) : null,
        ten_khoa_hoc?.trim() || null,
        thu_tu !== undefined ? Number(thu_tu) : null,
        so_buoi !== undefined ? Number(so_buoi) : null,
        hoc_phi_mac_dinh !== undefined ? Number(hoc_phi_mac_dinh) : null,
        diem_dau_vao_tu !== undefined ? Number(diem_dau_vao_tu) : null,
        diem_dau_vao_den !== undefined ? Number(diem_dau_vao_den) : null,
        khoaHocId,
      ]
    );
    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy khóa học.', 404);
    }
    return ok(res, result.rows[0], 'Cập nhật khóa học thành công.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllKhoaHoc, createKhoaHoc, updateKhoaHoc };