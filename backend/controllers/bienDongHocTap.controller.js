const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

// 1. LẤY DANH SÁCH BẢO LƯU (Đã viết sẵn)
const getAllBaoLuu = async (req, res, next) => {
  try {
    const { trang_thai, keyword } = req.query;
    const values = [];
    const conditions = [];

    if (trang_thai && String(trang_thai).trim() !== '') {
      values.push(String(trang_thai).trim());
      conditions.push(`bl.trang_thai = $${values.length}`);
    }
    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         bl.*,
         lh.ten_lop,
         hv.ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien
       FROM bao_luu bl
       JOIN ghi_danh gd ON bl.ghi_danh_id = gd.id
       JOIN lop_hoc lh ON gd.lop_hoc_id = lh.id
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY bl.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách bảo lưu thành công.');
  } catch (error) {
    next(error);
  }
};

// 2. LẤY DANH SÁCH CHUYỂN LỚP (Đã viết sẵn)
const getAllChuyenLop = async (req, res, next) => {
  try {
    const { keyword } = req.query;
    const values = [];
    const conditions = [];

    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         cl.*,
         hv.ma_hoc_vien,
         nd.ho_ten AS ten_hoc_vien,
         lh_cu.ten_lop AS ten_lop_cu,
         lh_moi.ten_lop AS ten_lop_moi
       FROM chuyen_lop cl
       JOIN ghi_danh gd_cu ON cl.ghi_danh_cu_id = gd_cu.id
       JOIN dang_ky_lo_trinh dk ON gd_cu.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       JOIN lop_hoc lh_cu ON cl.lop_cu_id = lh_cu.id
       JOIN lop_hoc lh_moi ON cl.lop_moi_id = lh_moi.id
       ${whereClause}
       ORDER BY cl.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách chuyển lớp thành công.');
  } catch (error) {
    next(error);
  }
};

const createBaoLuu = async (req, res, next) => {
  const { ghi_danh_id, ngay_bat_dau, ngay_ket_thuc_du_kien, ly_do } = req.body;

  if (!ghi_danh_id || !Number.isInteger(Number(ghi_danh_id)) || !ngay_bat_dau || !ly_do || !String(ly_do).trim()) {
    return fail(res, 'Vui lòng nhập đủ thông tin ghi danh, ngày bắt đầu và lý do bảo lưu.', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT id, trang_thai FROM ghi_danh WHERE id = $1`,
      [Number(ghi_danh_id)]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy hồ sơ ghi danh.', 404);
    }

    if (result.rows[0].trang_thai !== 'Đang học') {
      await client.query('ROLLBACK');
      return fail(res, 'Chỉ học viên đang học mới được phép bảo lưu.', 400);
    }

    const nguoiDuyetId = req.user?.id || null;

    const blRes = await client.query(
      `INSERT INTO bao_luu (ghi_danh_id, ngay_bat_dau, ngay_ket_thuc_du_kien, ly_do, nguoi_duyet_id, trang_thai)
       VALUES ($1, $2, $3, $4, $5, 'Đang bảo lưu')
       RETURNING *`,
      [
        Number(ghi_danh_id),
        ngay_bat_dau,
        ngay_ket_thuc_du_kien || null,
        String(ly_do).trim(),
        nguoiDuyetId,
      ]
    );

    await client.query(
      `UPDATE ghi_danh SET trang_thai = 'Bảo lưu' WHERE id = $1`,
      [Number(ghi_danh_id)]
    );

    await client.query('COMMIT');
    return ok(res, blRes.rows[0], 'Tạo hồ sơ bảo lưu thành công.', 201);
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

    if (!ghi_danh_cu_id || !lop_moi_id) {
      return fail(res, 'Vui lòng chọn hồ sơ ghi danh hiện tại và lớp học muốn chuyển đến.', 400);
    }

    await client.query('BEGIN');

    const gdCuRes = await client.query(`SELECT * FROM ghi_danh WHERE id = $1`, [Number(ghi_danh_cu_id)]);
    if (gdCuRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy thông tin ghi danh hiện tại.', 404);
    }
    const gdCu = gdCuRes.rows[0];

    if (Number(gdCu.lop_hoc_id) === Number(lop_moi_id)) {
      await client.query('ROLLBACK');
      return fail(res, 'Lớp chuyển đến không được trùng với lớp hiện tại.', 400);
    }

    const lopMoiRes = await client.query(
      `SELECT lh.id, lh.si_so_toi_da,
              (SELECT COUNT(*)::int FROM ghi_danh WHERE lop_hoc_id = lh.id AND trang_thai = 'Đang học') AS si_so_hien_tai
       FROM lop_hoc lh WHERE lh.id = $1`,
      [Number(lop_moi_id)]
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
      [gdCu.dang_ky_lo_trinh_id, Number(lop_moi_id)]
    );

    const clRes = await client.query(
      `INSERT INTO chuyen_lop (ghi_danh_cu_id, ghi_danh_moi_id, lop_cu_id, lop_moi_id, ly_do, nguoi_thuc_hien_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        gdCu.id,
        gdMoiRes.rows[0].id,
        gdCu.lop_hoc_id,
        Number(lop_moi_id),
        ly_do?.trim() || null,
        req.user?.id || null,
      ]
    );

    await client.query('COMMIT');
    return ok(res, { chuyen_lop: clRes.rows[0], ghi_danh_moi: gdMoiRes.rows[0] }, 'Chuyển lớp thành công.', 201);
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