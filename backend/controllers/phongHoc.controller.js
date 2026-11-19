const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllPhongHoc = async (req, res, next) => {
  try {
    const query = await pool.query(
      "SELECT * FROM phong_hoc WHERE trang_thai = 'Hoạt động' ORDER BY id ASC"
    );
    return ok(res, query.rows, 'Lấy danh sách phòng thành công.');
  } catch (error) {
    next(error);
  }
};

const createPhongHoc = async (req, res, next) => {
  try {
    const { ten_phong, suc_chua } = req.body;

    if (!ten_phong || ten_phong.trim() === '') {
      return fail(res, 'Vui lòng nhập tên phòng học.', 400);
    }
    if (!suc_chua || Number(suc_chua) <= 0) {
      return fail(res, 'Sức chứa phòng học phải lớn hơn 0.', 400);
    }

    const result = await pool.query(
      `INSERT INTO phong_hoc (ten_phong, suc_chua)
       VALUES ($1, $2)
       RETURNING *`,
      [ten_phong.trim(), Number(suc_chua)]
    );

    return ok(res, result.rows[0], 'Thêm phòng học thành công.', 201);
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Tên phòng học đã tồn tại.', 400);
    }
    next(error);
  }
};

const updatePhongHoc = async (req, res, next) => {
  try {
    const phongHocId = req.params.id?.trim();
    if (!phongHocId) {
      return fail(res, 'ID phòng học không hợp lệ.', 400);
    }

    const { ten_phong, suc_chua, trang_thai } = req.body;

    if (suc_chua !== undefined && Number(suc_chua) <= 0) {
      return fail(res, 'Sức chứa phòng học phải lớn hơn 0.', 400);
    }

    const result = await pool.query(
      `UPDATE phong_hoc
       SET ten_phong = COALESCE($1, ten_phong),
           suc_chua = COALESCE($2, suc_chua),
           trang_thai = COALESCE($3, trang_thai)
       WHERE id = $4
       RETURNING *`,
      [
        ten_phong?.trim() || null,
        suc_chua !== undefined ? Number(suc_chua) : null,
        trang_thai?.trim() || null,
        phongHocId,
      ]
    );

    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy phòng học.', 404);
    }

    return ok(res, result.rows[0], 'Cập nhật phòng học thành công.');
  } catch (error) {
    if (error.code === '23505') {
      return fail(res, 'Tên phòng học đã tồn tại.', 400);
    }
    next(error);
  }
};

module.exports = { getAllPhongHoc, createPhongHoc, updatePhongHoc };