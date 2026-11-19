const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllBaoLuu = async (req, res, next) => {
  try {
    const { keyword } = req.query;
    const values = [];
    const conditions = [`dk.trang_thai = 'Bảo lưu'`];

    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.id ILIKE $${values.length})`);
    }

    const result = await pool.query(
      `SELECT 
         dk.*,
         hv.id AS ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien,
         kh.ten_khoa_hoc,
         (
           SELECT nk.ly_do FROM nhat_ky_thao_tac nk
           WHERE nk.bang_tac_dong = 'dang_ky_lo_trinh' AND nk.ban_ghi_id = dk.id AND nk.hanh_dong = 'BAO_LUU'
           ORDER BY nk.thoi_gian DESC LIMIT 1
         ) AS ly_do_bao_luu
       FROM dang_ky_lo_trinh dk
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       JOIN khoa_hoc kh ON dk.khoa_bat_dau_id = kh.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY dk.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách bảo lưu thành công.');
  } catch (error) {
    next(error);
  }
};

const getAllChuyenLop = async (req, res, next) => {
  try {
    const { keyword } = req.query;
    const values = [];
    const conditions = [`nk.hanh_dong = 'CHUYEN_LOP'`];

    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.id ILIKE $${values.length})`);
    }

    const result = await pool.query(
      `SELECT 
         nk.id,
         nk.ly_do,
         nk.thoi_gian AS ngay_chuyen,
         gd.id AS ghi_danh_moi_id,
         lh.ten_lop AS ten_lop_moi,
         hv.id AS ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien
       FROM nhat_ky_thao_tac nk
       JOIN ghi_danh gd ON nk.ban_ghi_id = gd.id
       JOIN lop_hoc lh ON gd.lop_hoc_id = lh.id
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY nk.thoi_gian DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách chuyển lớp thành công.');
  } catch (error) {
    next(error);
  }
};

const createBaoLuu = async (req, res, next) => {
  const { dang_ky_lo_trinh_id, ly_do } = req.body;
  const dkId = dang_ky_lo_trinh_id ? String(dang_ky_lo_trinh_id).trim() : '';

  if (!dkId || !ly_do || String(ly_do).trim() === '') {
    return fail(res, 'Vui lòng cung cấp mã đăng ký lộ trình và lý do bảo lưu.', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dkRes = await client.query(
      `SELECT id, trang_thai FROM dang_ky_lo_trinh WHERE id = $1`,
      [dkId]
    );
    if (dkRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy hồ sơ đăng ký lộ trình.', 404);
    }
    if (dkRes.rows[0].trang_thai !== 'Đang học') {
      await client.query('ROLLBACK');
      return fail(res, 'Chỉ học viên đang học mới được phép bảo lưu.', 400);
    }

    const updatedDk = await client.query(
      `UPDATE dang_ky_lo_trinh SET trang_thai = 'Bảo lưu' WHERE id = $1 RETURNING *`,
      [dkId]
    );

    await client.query(
      `UPDATE ghi_danh SET trang_thai = 'Bảo lưu' WHERE dang_ky_lo_trinh_id = $1 AND trang_thai = 'Đang học'`,
      [dkId]
    );

    await client.query(
      `INSERT INTO nhat_ky_thao_tac (tai_khoan_id, hanh_dong, bang_tac_dong, ban_ghi_id, ly_do)
       VALUES ($1, 'BAO_LUU', 'dang_ky_lo_trinh', $2, $3)`,
      [req.user?.id || null, dkId, String(ly_do).trim()]
    );

    await client.query('COMMIT');
    return ok(res, updatedDk.rows[0], 'Bảo lưu lộ trình học thành công.', 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const createChuyenLop = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { ghi_danh_cu_id, lop_moi_id, ly_do } = req.body;
    const gdCuId = ghi_danh_cu_id ? String(ghi_danh_cu_id).trim() : '';
    const lopMoiId = lop_moi_id ? String(lop_moi_id).trim() : '';

    if (!gdCuId || !lopMoiId) {
      return fail(res, 'Vui lòng chọn hồ sơ ghi danh hiện tại và lớp học muốn chuyển đến.', 400);
    }

    await client.query('BEGIN');

    const gdCuRes = await client.query(`SELECT * FROM ghi_danh WHERE id = $1`, [gdCuId]);
    if (gdCuRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy thông tin ghi danh hiện tại.', 404);
    }
    const gdCu = gdCuRes.rows[0];

    if (String(gdCu.lop_hoc_id).trim() === lopMoiId) {
      await client.query('ROLLBACK');
      return fail(res, 'Lớp chuyển đến không được trùng với lớp hiện tại.', 400);
    }

    const lopMoiRes = await client.query(
      `SELECT lh.id, lh.ten_lop, lh.si_so_toi_da,
              (SELECT COUNT(*)::int FROM ghi_danh WHERE lop_hoc_id = lh.id AND trang_thai = 'Đang học') AS si_so_hien_tai
       FROM lop_hoc lh WHERE lh.id = $1`,
      [lopMoiId]
    );
    if (lopMoiRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy lớp học mới.', 404);
    }
    if (lopMoiRes.rows[0].si_so_hien_tai >= lopMoiRes.rows[0].si_so_toi_da) {
      await client.query('ROLLBACK');
      return fail(res, 'Lớp học mới đã đạt sĩ số tối đa.', 400);
    }

    await client.query(`UPDATE ghi_danh SET trang_thai = 'Đã chuyển lớp' WHERE id = $1`, [gdCu.id]);

    const gdMoiRes = await client.query(
      `INSERT INTO ghi_danh (dang_ky_lo_trinh_id, lop_hoc_id, ngay_ghi_danh, trang_thai)
       VALUES ($1, $2, CURRENT_DATE, 'Đang học')
       RETURNING *`,
      [gdCu.dang_ky_lo_trinh_id, lopMoiId]
    );

    const noiDungLog = `Chuyển từ lớp ID ${gdCu.lop_hoc_id} sang lớp ${lopMoiRes.rows[0].ten_lop}${ly_do ? ': ' + String(ly_do).trim() : ''}`;

    await client.query(
      `INSERT INTO nhat_ky_thao_tac (tai_khoan_id, hanh_dong, bang_tac_dong, ban_ghi_id, ly_do)
       VALUES ($1, 'CHUYEN_LOP', 'ghi_danh', $2, $3)`,
      [req.user?.id || null, gdMoiRes.rows[0].id, noiDungLog]
    );

    await client.query('COMMIT');
    return ok(res, gdMoiRes.rows[0], 'Chuyển lớp thành công.', 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = {
  getAllBaoLuu,
  getAllChuyenLop,
  createBaoLuu,
  createChuyenLop,
};