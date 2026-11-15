const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

// 1. LẤY DANH SÁCH THÔNG BÁO (Đã viết sẵn)
const getAllThongBao = async (req, res, next) => {
  try {
    const { doi_tuong_nhan, lop_hoc_id } = req.query;
    const values = [];
    const conditions = [];

    if (doi_tuong_nhan && String(doi_tuong_nhan).trim() !== '') {
      values.push(String(doi_tuong_nhan).trim());
      conditions.push(`tb.doi_tuong_nhan = $${values.length}`);
    }
    if (lop_hoc_id && String(lop_hoc_id).trim() !== '' && Number.isInteger(Number(lop_hoc_id))) {
      values.push(Number(lop_hoc_id));
      conditions.push(`tb.lop_hoc_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         tb.*,
         nd.ho_ten AS ten_nguoi_gui,
         lh.ten_lop
       FROM thong_bao tb
       LEFT JOIN nguoi_dung nd ON tb.nguoi_tao_id = nd.id
       LEFT JOIN lop_hoc lh ON tb.lop_hoc_id = lh.id
       ${whereClause}
       ORDER BY tb.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách thông báo thành công.');
  } catch (error) {
    next(error);
  }
};

const createThongBao = async (req, res, next) => {
  try {
    const { tieu_de, noi_dung, doi_tuong_nhan, lop_hoc_id } = req.body;

    if (
      !tieu_de ||
      String(tieu_de).trim() === '' ||
      !noi_dung ||
      String(noi_dung).trim() === ''
    ) {
      return fail(res, 'Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.', 400);
    }

    const nguoiTaoId = req.user?.id || null;
    const doiTuong =
      doi_tuong_nhan && String(doi_tuong_nhan).trim() !== ''
        ? String(doi_tuong_nhan).trim()
        : 'Tất cả';
    const lopHocId =
      lop_hoc_id && String(lop_hoc_id).trim() !== '' && Number.isInteger(Number(lop_hoc_id))
        ? Number(lop_hoc_id)
        : null;

    const result = await pool.query(
      `INSERT INTO thong_bao (tieu_de, noi_dung, doi_tuong_nhan, lop_hoc_id, nguoi_tao_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [String(tieu_de).trim(), String(noi_dung).trim(), doiTuong, lopHocId, nguoiTaoId]
    );

    return ok(res, result.rows[0], 'Gửi thông báo thành công.', 201);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllThongBao,
  createThongBao,
};