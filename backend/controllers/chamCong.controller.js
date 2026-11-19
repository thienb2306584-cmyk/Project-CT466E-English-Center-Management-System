const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllChamCong = async (req, res, next) => {
  try {
    const { nhan_vien_id, thang, nam } = req.query;
    const values = [];
    const conditions = [];

    if (nhan_vien_id && String(nhan_vien_id).trim() !== '') {
      values.push(String(nhan_vien_id).trim());
      conditions.push(`cc.nhan_vien_id = $${values.length}`);
    }
    if (thang && String(thang).trim() !== '' && Number.isInteger(Number(thang))) {
      values.push(Number(thang));
      conditions.push(`EXTRACT(MONTH FROM cc.ngay_cham_cong) = $${values.length}`);
    }
    if (nam && String(nam).trim() !== '' && Number.isInteger(Number(nam))) {
      values.push(Number(nam));
      conditions.push(`EXTRACT(YEAR FROM cc.ngay_cham_cong) = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         cc.*,
         nv.id AS ma_nhan_vien,
         nd.ho_ten AS ten_nhan_vien
       FROM cham_cong cc
       JOIN nhan_vien nv ON cc.nhan_vien_id = nv.id
       JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY cc.ngay_cham_cong DESC, cc.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách chấm công thành công.');
  } catch (error) {
    next(error);
  }
};

const createChamCong = async (req, res, next) => {
  try {
    const { nhan_vien_id, ngay_cham_cong, gio_vao, gio_ra, trang_thai } = req.body;
    const nvId = nhan_vien_id ? String(nhan_vien_id).trim() : '';

    if (!nvId) {
      return fail(res, 'Vui lòng chọn nhân viên hợp lệ.', 400);
    }

    const ngay = ngay_cham_cong && String(ngay_cham_cong).trim() !== ''
      ? String(ngay_cham_cong).trim()
      : new Date().toISOString().slice(0, 10);

    const check = await pool.query(
      `SELECT id FROM cham_cong WHERE nhan_vien_id = $1 AND ngay_cham_cong = $2`,
      [nvId, ngay]
    );
    if (check.rows.length > 0) {
      return fail(res, 'Nhân viên này đã được chấm công trong ngày đã chọn.', 409);
    }

    const result = await pool.query(
      `INSERT INTO cham_cong (nhan_vien_id, ngay_cham_cong, gio_vao, gio_ra, trang_thai)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        nvId,
        ngay,
        gio_vao && String(gio_vao).trim() !== '' ? String(gio_vao).trim() : null,
        gio_ra && String(gio_ra).trim() !== '' ? String(gio_ra).trim() : null,
        trang_thai && String(trang_thai).trim() !== '' ? String(trang_thai).trim() : 'Có mặt',
      ]
    );

    return ok(res, result.rows[0], 'Chấm công thành công.', 201);
  } catch (error) {
    if (error.code === '23503') {
      return fail(res, 'Mã nhân viên không tồn tại.', 400);
    }
    next(error);
  }
};

module.exports = {
  getAllChamCong,
  createChamCong,
};