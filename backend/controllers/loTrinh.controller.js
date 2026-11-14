const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllLoTrinh = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM lo_trinh ORDER BY id ASC');
    return ok(res, result.rows, 'Lấy danh sách lộ trình thành công.');
  } catch (error) {
    next(error);
  }
};

const createLoTrinh = async (req, res, next) => {
  try {
    const { ten_lo_trinh, mo_ta } = req.body;
    if (!ten_lo_trinh || ten_lo_trinh.trim() === '') {
      return fail(res, 'Vui lòng nhập tên lộ trình.', 400);
    }

    // TODO 1: Viết câu lệnh INSERT INTO lo_trinh (ten_lo_trinh, mo_ta) VALUES ($1, $2) RETURNING *
    // Lưu vào biến result, sau đó return ok(res, result.rows[0], 'Thêm lộ trình thành công.', 201)
    const result = await pool.query(
        `INSERT INTO lo_trinh (ten_lo_trinh, mo_ta) VALUES ($1, $2) RETURNING *`,
        [ten_lo_trinh.trim(),mo_ta.trim() || null]
    );
    return ok(res,result.rows[0], 'Thêm lộ trình mới thành công', 201);
  } catch (error) {
    next(error);
  }
};

const updateLoTrinh = async (req, res, next) => {
  try {
    const loTrinhId = Number(req.params.id);
    if (!Number.isInteger(loTrinhId) || loTrinhId <= 0) {
      return fail(res, 'ID lộ trình không hợp lệ.', 400);
    }

    const { ten_lo_trinh, mo_ta } = req.body;

    // TODO 2: Viết câu lệnh UPDATE lo_trinh dùng COALESCE cho ten_lo_trinh và mo_ta
    // WHERE id = $3 RETURNING *
    // Nếu result.rows.length === 0 -> return fail(res, 'Không tìm thấy lộ trình.', 404)
    // Ngược lại -> return ok(res, result.rows[0], 'Cập nhật lộ trình thành công.')
    const result = await pool.query(
      `UPDATE lo_trinh
       SET ten_lo_trinh = COALESCE($1, ten_lo_trinh),
           mo_ta = COALESCE($2, mo_ta)
       WHERE id = $3
       RETURNING *`,
      [ten_lo_trinh?.trim() || null, mo_ta?.trim() || null, loTrinhId]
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