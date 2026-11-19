const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getNhanVienIdFromUser = async (clientOrPool, user) => {
  if (!user?.id) return null;
  const res = await clientOrPool.query(
    `SELECT nv.id
     FROM nhan_vien nv
     JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
     WHERE nd.tai_khoan_id = $1 OR nd.id = $1
     LIMIT 1`,
    [user.id]
  );
  return res.rows.length > 0 ? res.rows[0].id : null;
};

const getAllDonXinNghi = async (req, res, next) => {
  try {
    const { trang_thai_duyet, keyword } = req.query;
    const values = [];
    const conditions = [];

    if (trang_thai_duyet && String(trang_thai_duyet).trim() !== '') {
      values.push(String(trang_thai_duyet).trim());
      conditions.push(`dxn.trang_thai_duyet = $${values.length}`);
    }
    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.id ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         dxn.*,
         hv.id AS ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien,
         kh.ten_khoa_hoc
       FROM don_xin_nghi_hoc dxn
       JOIN dang_ky_lo_trinh dk ON dxn.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       JOIN khoa_hoc kh ON dk.khoa_bat_dau_id = kh.id
       ${whereClause}
       ORDER BY dxn.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách đơn xin nghỉ học thành công.');
  } catch (error) {
    next(error);
  }
};

const createDonXinNghi = async (req, res, next) => {
  try {
    const { dang_ky_lo_trinh_id, ly_do, so_buoi_chua_hoc, so_tien_hoan } = req.body;
    const dkId = dang_ky_lo_trinh_id ? String(dang_ky_lo_trinh_id).trim() : '';

    if (!dkId || !ly_do || String(ly_do).trim() === '') {
      return fail(res, 'Vui lòng cung cấp mã đăng ký lộ trình và lý do xin nghỉ học.', 400);
    }

    const check = await pool.query(
      `SELECT id FROM don_xin_nghi_hoc WHERE dang_ky_lo_trinh_id = $1 AND trang_thai_duyet = 'Chờ duyệt'`,
      [dkId]
    );
    if (check.rows.length > 0) {
      return fail(res, 'Đăng ký lộ trình này đã có đơn xin nghỉ đang chờ duyệt.', 409);
    }

    const result = await pool.query(
      `INSERT INTO don_xin_nghi_hoc (
         dang_ky_lo_trinh_id, ly_do, trang_thai_duyet, so_buoi_chua_hoc, so_tien_hoan
       )
       VALUES ($1, $2, 'Chờ duyệt', $3, $4)
       RETURNING *`,
      [
        dkId,
        String(ly_do).trim(),
        so_buoi_chua_hoc !== undefined ? Number(so_buoi_chua_hoc) : 0,
        so_tien_hoan !== undefined ? Number(so_tien_hoan) : 0,
      ]
    );

    return ok(res, result.rows[0], 'Gửi đơn xin nghỉ học thành công.', 201);
  } catch (error) {
    if (error.code === '23503') {
      return fail(res, 'Mã đăng ký lộ trình không tồn tại.', 400);
    }
    next(error);
  }
};

const duyetDonVaXepHocBu = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const donId = Number(req.params.id);
    if (!Number.isInteger(donId) || donId <= 0) {
      return fail(res, 'ID đơn xin nghỉ không hợp lệ.', 400);
    }

    const { trang_thai_duyet, so_buoi_chua_hoc, so_tien_hoan } = req.body;
    if (!['Đã duyệt', 'Từ chối'].includes(trang_thai_duyet)) {
      return fail(res, 'Trạng thái duyệt chỉ nhận "Đã duyệt" hoặc "Từ chối".', 400);
    }

    await client.query('BEGIN');

    const nguoiDuyetId = await getNhanVienIdFromUser(client, req.user);

    const donRes = await client.query(
      `UPDATE don_xin_nghi_hoc
       SET trang_thai_duyet = $1,
           nguoi_duyet_id = $2,
           ngay_duyet = CURRENT_DATE,
           so_buoi_chua_hoc = COALESCE($3, so_buoi_chua_hoc),
           so_tien_hoan = COALESCE($4, so_tien_hoan)
       WHERE id = $5
       RETURNING *`,
      [
        trang_thai_duyet,
        nguoiDuyetId,
        so_buoi_chua_hoc !== undefined ? Number(so_buoi_chua_hoc) : null,
        so_tien_hoan !== undefined ? Number(so_tien_hoan) : null,
        donId,
      ]
    );

    if (donRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy đơn xin nghỉ học.', 404);
    }

    const don = donRes.rows[0];
    if (trang_thai_duyet === 'Đã duyệt') {
      await client.query(
        `UPDATE dang_ky_lo_trinh SET trang_thai = 'Nghỉ học' WHERE id = $1`,
        [don.dang_ky_lo_trinh_id]
      );
      await client.query(
        `UPDATE ghi_danh SET trang_thai = 'Nghỉ học' WHERE dang_ky_lo_trinh_id = $1 AND trang_thai = 'Đang học'`,
        [don.dang_ky_lo_trinh_id]
      );
    }

    await client.query('COMMIT');
    return ok(res, don, `Đã cập nhật trạng thái đơn thành "${trang_thai_duyet}".`);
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
    const { buoi_hoc_id, giang_vien_id, tao_buoi_bu, ngay_hoc_moi, ca_hoc_moi, ly_do_nghi } = req.body;
    const gvId = giang_vien_id && String(giang_vien_id).trim() !== '' ? String(giang_vien_id).trim() : null;

    if (!buoi_hoc_id || !Number.isInteger(Number(buoi_hoc_id))) {
      return fail(res, 'Vui lòng chọn buổi học hợp lệ.', 400);
    }

    await client.query('BEGIN');

    const bhRes = await client.query(`SELECT * FROM buoi_hoc WHERE id = $1`, [Number(buoi_hoc_id)]);
    if (bhRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy buổi học.', 404);
    }
    const bhGoc = bhRes.rows[0];

    if (tao_buoi_bu) {
      if (!ngay_hoc_moi || !ca_hoc_moi) {
        await client.query('ROLLBACK');
        return fail(res, 'Vui lòng nhập ngày học mới và ca học mới cho buổi học bù.', 400);
      }

      await client.query(
        `UPDATE buoi_hoc SET trang_thai = 'Nghỉ', ly_do_nghi = $1 WHERE id = $2`,
        [ly_do_nghi?.trim() || 'Dời lịch học bù', bhGoc.id]
      );

      const buoiBuRes = await client.query(
        `INSERT INTO buoi_hoc (lop_hoc_id, giang_vien_id, buoi_goc_id, ngay_hoc, ca_hoc, trang_thai)
         VALUES ($1, $2, $3, $4, $5, 'Chưa diễn ra')
         RETURNING *`,
        [
          bhGoc.lop_hoc_id,
          gvId || bhGoc.giang_vien_id,
          bhGoc.id,
          ngay_hoc_moi,
          String(ca_hoc_moi).trim(),
        ]
      );

      await client.query('COMMIT');
      return ok(res, buoiBuRes.rows[0], 'Đã báo nghỉ buổi gốc và tạo buổi học bù thành công.', 201);
    }

    if (!gvId) {
      await client.query('ROLLBACK');
      return fail(res, 'Vui lòng chọn giảng viên dạy thay.', 400);
    }

    const updateRes = await client.query(
      `UPDATE buoi_hoc
       SET giang_vien_id = $1,
           ly_do_nghi = COALESCE($2, ly_do_nghi)
       WHERE id = $3
       RETURNING *`,
      [gvId, ly_do_nghi?.trim() || null, bhGoc.id]
    );

    await client.query('COMMIT');
    return ok(res, updateRes.rows[0], 'Phân công giảng viên dạy thay thành công.');
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23503') {
      return fail(res, 'Mã giảng viên không tồn tại.', 400);
    }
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