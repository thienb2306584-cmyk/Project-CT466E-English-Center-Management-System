const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllLoTrinh = async (req, res, next) => {
  try {
    const { keyword } = req.query;
    const values = [];
    const conditions = ["trang_thai = 'Hoạt động'"];

    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`ten_lo_trinh ILIKE $${values.length}`);
    }

    const result = await pool.query(
      `SELECT * FROM lo_trinh WHERE ${conditions.join(' AND ')} ORDER BY id ASC`,
      values
    );
    return ok(res, result.rows, 'Lấy danh sách lộ trình thành công.');
  } catch (error) {
    next(error);
  }
};

const createLoTrinh = async (req, res, next) => {
  try {
    const {ten_lo_trinh, mo_ta } = req.body;
    if (!ten_lo_trinh || ten_lo_trinh.trim() === '') {
      return fail(res, 'Vui lòng nhập tên lộ trình.', 400);
    }

    const result = await pool.query(
        `INSERT INTO lo_trinh (ten_lo_trinh, mo_ta) VALUES ($1, $2) RETURNING *`,
        [ten_lo_trinh?.trim(), mo_ta?.trim() || null]
    );
    return ok(res,result.rows[0], 'Thêm lộ trình mới thành công', 201);
  } catch (error) {
    next(error);
  }
};
// update dùng luôn cho delete 
const updateLoTrinh = async (req, res, next) => {
  try {
    const loTrinhId = req.params.id?.trim();
    if (!loTrinhId) {
      return fail(res, 'Mã lộ trình không hợp lệ.', 400);
    }

    const { ten_lo_trinh, mo_ta, trang_thai } = req.body;

    const result = await pool.query(
      `UPDATE lo_trinh
       SET ten_lo_trinh = COALESCE($1, ten_lo_trinh),
           mo_ta = COALESCE($2, mo_ta),
           trang_thai = COALESCE($3, trang_thai)
       WHERE id = $4
       RETURNING *`,
      [ten_lo_trinh?.trim() || null, mo_ta?.trim() || null, trang_thai?.trim() || null, loTrinhId]
    );
    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy lộ trình.', 404);
    }
    return ok(res, result.rows[0], 'Cập nhật lộ trình thành công.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllLoTrinh, createLoTrinh, updateLoTrinh };