const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllChamCong = async (req, res, next) => {
  try {
    const { nhan_vien_id, thang, nam } = req.query;
    const values = [];
    const conditions = [];

    if (nhan_vien_id && String(nhan_vien_id).trim() !== '' && Number.isInteger(Number(nhan_vien_id))) {
      values.push(Number(nhan_vien_id));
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
         nv.ma_nhan_vien, nv.chuc_vu,
         nd.ho_ten AS ten_nhan_vien,
         bh.ca_hoc
       FROM cham_cong cc
       JOIN nhan_vien nv ON cc.nhan_vien_id = nv.id
       JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       LEFT JOIN buoi_hoc bh ON cc.buoi_hoc_id = bh.id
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
    const { nhan_vien_id, buoi_hoc_id, ngay_cham_cong, so_cong, trang_thai, ghi_chu } = req.body;

    if (
      !nhan_vien_id ||
      !Number.isInteger(Number(nhan_vien_id)) ||
      Number(nhan_vien_id) <= 0 ||
      !ngay_cham_cong ||
      String(ngay_cham_cong).trim() === ''
    ) {
      return fail(res, 'Vui lòng cung cấp nhân viên hợp lệ và ngày chấm công.', 400);
    }

    const hasBuoiHoc = buoi_hoc_id !== undefined && buoi_hoc_id !== null && String(buoi_hoc_id).trim() !== '';
    if (hasBuoiHoc) {
      if (!Number.isInteger(Number(buoi_hoc_id)) || Number(buoi_hoc_id) <= 0) {
        return fail(res, 'ID buổi học không hợp lệ.', 400);
      }

      const check = await pool.query(
        `SELECT id FROM cham_cong WHERE buoi_hoc_id = $1 AND nhan_vien_id = $2`,
        [Number(buoi_hoc_id), Number(nhan_vien_id)]
      );

      if (check.rows.length > 0) {
        return fail(res, 'Buổi học này đã được chấm công cho giảng viên rồi.', 409);
      }
    }

    const result = await pool.query(
      `INSERT INTO cham_cong (nhan_vien_id, buoi_hoc_id, ngay_cham_cong, so_cong, trang_thai, ghi_chu)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        Number(nhan_vien_id),
        hasBuoiHoc ? Number(buoi_hoc_id) : null,
        ngay_cham_cong,
        so_cong !== undefined && String(so_cong).trim() !== '' ? Number(so_cong) : 1,
        trang_thai?.trim() || 'Có mặt',
        ghi_chu?.trim() || null,
      ]
    );

    return ok(res, result.rows[0], 'Chấm công thành công.', 201);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllChamCong,
  createChamCong,
};