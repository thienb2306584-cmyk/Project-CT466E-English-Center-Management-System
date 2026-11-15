const pool = require('../config/db');
const { ok, fail } = require('../utils/response');


const getAllDonXinNghi = async (req, res, next) => {
  try {
    const { trang_thai, lop_hoc_id, keyword } = req.query;
    const values = [];
    const conditions = [];

    if (trang_thai && String(trang_thai).trim() !== '') {
      values.push(String(trang_thai).trim());
      conditions.push(`dxn.trang_thai = $${values.length}`);
    }
    if (lop_hoc_id && String(lop_hoc_id).trim() !== '' && Number.isInteger(Number(lop_hoc_id))) {
      values.push(Number(lop_hoc_id));
      conditions.push(`bh.lop_hoc_id = $${values.length}`);
    }
    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         dxn.*,
         hv.ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien,
         bh.ngay_hoc, bh.ca_hoc, bh.lop_hoc_id,
         lh.ten_lop
       FROM don_xin_nghi dxn
       JOIN ghi_danh gd ON dxn.ghi_danh_id = gd.id
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       JOIN buoi_hoc bh ON dxn.buoi_hoc_id = bh.id
       JOIN lop_hoc lh ON bh.lop_hoc_id = lh.id
       ${whereClause}
       ORDER BY dxn.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách đơn xin nghỉ thành công.');
  } catch (error) {
    next(error);
  }
};

const createDonXinNghi = async (req, res, next) => {
  try {
    const { ghi_danh_id, buoi_hoc_id, ly_do } = req.body;
    if (
      !ghi_danh_id ||
      !Number.isInteger(Number(ghi_danh_id)) ||
      Number(ghi_danh_id) <= 0 ||
      !buoi_hoc_id ||
      !Number.isInteger(Number(buoi_hoc_id)) ||
      Number(buoi_hoc_id) <= 0 ||
      !ly_do ||
      String(ly_do).trim() === ''
    ) {
      return fail(res, 'Vui lòng cung cấp đầy đủ thông tin ghi danh, buổi học và lý do xin nghỉ.', 400);
    }
    const check = await pool.query(`
      select * from don_xin_nghi where ghi_danh_id = $1 and buoi_hoc_id = $2
      `, [ghi_danh_id, buoi_hoc_id]);
    if(check.rows.length > 0) return fail(res, 'Bạn đã gửi đơn xin nghỉ cho buổi học này rồi.', 409);
    const result = await pool.query(`INSERT INTO don_xin_nghi (ghi_danh_id, buoi_hoc_id, ly_do, trang_thai)
      VALUES ($1, $2, $3, 'Chờ duyệt') RETURNING *`,[ghi_danh_id, buoi_hoc_id, ly_do]);
    return ok(res, result.rows[0], 'Gửi đơn xin nghỉ thành công.', 201);
  } catch (error) {
    next(error);
  }
};

const duyetDonVaXepHocBu = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const donId = Number(req.params.id);
    const {
      trang_thai,
      nguoi_duyet_id,
      ghi_chu_duyet,
      xep_hoc_bu,
      giang_vien_id,
      phong_hoc_id,
      ngay_hoc_bu,
      ca_hoc_bu,
    } = req.body;

    if (!['Đã duyệt', 'Từ chối'].includes(trang_thai)) {
      return fail(res, 'Trạng thái duyệt chỉ nhận "Đã duyệt" hoặc "Từ chối".', 400);
    }

    await client.query('BEGIN');

    const donRes = await client.query(
      `UPDATE don_xin_nghi
       SET trang_thai = $1, nguoi_duyet_id = $2, ghi_chu_duyet = $3, ngay_duyet = CURRENT_DATE
       WHERE id = $4
       RETURNING *`,
      [trang_thai, nguoi_duyet_id ? Number(nguoi_duyet_id) : null, ghi_chu_duyet?.trim() || null, donId]
    );

    if (donRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy đơn xin nghỉ.', 404);
    }

    const don = donRes.rows[0];
    let lichHocBu = null;

    if (trang_thai === 'Đã duyệt' && xep_hoc_bu) {
      if (!giang_vien_id || !phong_hoc_id || !ngay_hoc_bu || !ca_hoc_bu) {
        await client.query('ROLLBACK');
        return fail(res, 'Vui lòng nhập đủ giảng viên, phòng học, ngày và ca học bù.', 400);
      }

      const buRes = await client.query(
        `INSERT INTO lich_hoc_bu (
          don_xin_nghi_id, ghi_danh_id, giang_vien_id, phong_hoc_id, ngay_hoc_bu, ca_hoc_bu, trang_thai
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'Đã xếp lịch')
        RETURNING *`,
        [donId, don.ghi_danh_id, Number(giang_vien_id), Number(phong_hoc_id), ngay_hoc_bu, ca_hoc_bu.trim()]
      );
      lichHocBu = buRes.rows[0];
    }

    await client.query('COMMIT');
    return ok(res, { don_xin_nghi: don, lich_hoc_bu: lichHocBu }, `Đã cập nhật trạng thái đơn thành "${trang_thai}".`);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const phanCongDayThay = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { buoi_hoc_id, giang_vien_day_thay_id, nguoi_phan_cong_id, ly_do } = req.body;

    if (!buoi_hoc_id || !giang_vien_day_thay_id) {
      return fail(res, 'Vui lòng chọn buổi học và giảng viên dạy thay.', 400);
    }

    await client.query('BEGIN');

    const bhRes = await client.query(
      `SELECT bh.id, lh.giang_vien_id AS giang_vien_goc_id
       FROM buoi_hoc bh
       JOIN lop_hoc lh ON bh.lop_hoc_id = lh.id
       WHERE bh.id = $1`,
      [Number(buoi_hoc_id)]
    );

    if (bhRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy buổi học.', 404);
    }

    const giangVienGocId = bhRes.rows[0].giang_vien_goc_id;
    if (Number(giang_vien_day_thay_id) === Number(giangVienGocId)) {
      await client.query('ROLLBACK');
      return fail(res, 'Giảng viên dạy thay không được trùng với giảng viên phụ trách lớp.', 400);
    }

    const pcRes = await client.query(
      `INSERT INTO phan_cong_day_thay (
        buoi_hoc_id, giang_vien_goc_id, giang_vien_day_thay_id, nguoi_phan_cong_id, ly_do, trang_thai
      )
      VALUES ($1, $2, $3, $4, $5, 'Đã phân công')
      RETURNING *`,
      [
        Number(buoi_hoc_id),
        giangVienGocId,
        Number(giang_vien_day_thay_id),
        nguoi_phan_cong_id ? Number(nguoi_phan_cong_id) : null,
        ly_do?.trim() || null,
      ]
    );

    await client.query('COMMIT');
    return ok(res, pcRes.rows[0], 'Phân công giảng viên dạy thay thành công.', 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = {
  getAllDonXinNghi,
  createDonXinNghi,
  duyetDonVaXepHocBu,
  phanCongDayThay,
};