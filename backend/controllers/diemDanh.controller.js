const pool = require('../config/db');
const { query } = require('../routes');
const { ok, fail } = require('../utils/response');

const getAllDiemDanh = async (req, res, next) => {
  try {
    const {keyword, buoi_hoc_id, lop_hoc_id } = req.query;
    const values = [];
    const conditions = [];

    if(keyword && String(keyword).trim()){
      values.push(`%${keyword.trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length})`);
    }
    if(buoi_hoc_id && Number.isInteger(Number(buoi_hoc_id)) && String(buoi_hoc_id).trim() !== ''){
      values.push(Number(buoi_hoc_id));
      conditions.push(`dd.buoi_hoc_id = $${values.length}`);
    }
    if(lop_hoc_id && Number.isInteger(Number(lop_hoc_id)) && String(lop_hoc_id).trim() !== ''){
      values.push(Number(lop_hoc_id));
      conditions.push(`bh.lop_hoc_id = $${values.length}`);
    }
    const whereClause = conditions.length > 0? `WHERE ${conditions.join(' AND ')}` : '';

    const query = await pool.query(
      `
      Select dd.*, bh.ngay_hoc, bh.ca_hoc, bh.lop_hoc_id,hv.ma_hoc_vien, nd.ho_ten AS ten_hoc_vien
      From diem_danh dd
      JOIN buoi_hoc bh ON dd.buoi_hoc_id = bh.id
      JOIN ghi_danh gd ON dd.ghi_danh_id = gd.id
      JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
      JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id 
      JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
      ${whereClause}
      ORDER BY bh.ngay_hoc ASC, nd.ho_ten ASC
      `, values
    );
    return ok(res, query.rows, 'Lấy danh sách điểm danh thành công');

  } catch (error) {
    next(error);
  }
};

const getBangDiemDanhTheoBuoi = async (req, res, next) => {
  try {
    const buoiHocId = Number(req.params.buoiHocId);
    if (!Number.isInteger(buoiHocId) || buoiHocId <= 0) {
      return fail(res, 'ID buổi học không hợp lệ.', 400);
    }

    const result = await pool.query(
      `SELECT 
        gd.id AS ghi_danh_id,
        hv.ma_hoc_vien,
        nd.ho_ten AS ten_hoc_vien,
        dd.id AS diem_danh_id,
        COALESCE(dd.trang_thai, 'Có mặt') AS trang_thai,
        dd.ghi_chu
       FROM buoi_hoc bh
       JOIN ghi_danh gd ON gd.lop_hoc_id = bh.lop_hoc_id AND gd.trang_thai = 'Đang học'
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       LEFT JOIN diem_danh dd ON dd.buoi_hoc_id = bh.id AND dd.ghi_danh_id = gd.id
       WHERE bh.id = $1
       ORDER BY nd.ho_ten ASC`,
      [buoiHocId]
    );

    return ok(res, result.rows, 'Lấy bảng điểm danh buổi học thành công.');
  } catch (error) {
    next(error);
  }
};

const luuDiemDanhBuoiHoc = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { buoi_hoc_id, danh_sach } = req.body;

    if (!buoi_hoc_id || !Array.isArray(danh_sach) || danh_sach.length === 0) {
      return fail(res, 'Vui lòng truyền buoi_hoc_id và danh_sach điểm danh hợp lệ.', 400);
    }

    await client.query('BEGIN');

    for (const item of danh_sach) {
      if (!item.ghi_danh_id) continue;
      await client.query(
        `INSERT INTO diem_danh (buoi_hoc_id, ghi_danh_id, trang_thai, ghi_chu)
         VALUES ($1, $2, COALESCE($3, 'Có mặt'), $4)
         ON CONFLICT (buoi_hoc_id, ghi_danh_id)
         DO UPDATE SET
           trang_thai = EXCLUDED.trang_thai,
           ghi_chu = EXCLUDED.ghi_chu`,
        [
          Number(buoi_hoc_id),
          Number(item.ghi_danh_id),
          item.trang_thai?.trim() || null,
          item.ghi_chu?.trim() || null,
        ]
      );
    }
    await client.query(
      `UPDATE buoi_hoc
       SET trang_thai = 'Đã diễn ra'
       WHERE id = $1 AND trang_thai = 'Chưa diễn ra'`,
      [Number(buoi_hoc_id)]
    );

    await client.query('COMMIT');
    return ok(res, null, 'Lưu điểm danh buổi học thành công.');
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = { getAllDiemDanh, getBangDiemDanhTheoBuoi, luuDiemDanhBuoiHoc };