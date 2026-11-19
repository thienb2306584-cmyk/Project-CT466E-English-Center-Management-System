const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllNhanVien = async (req, res, next) => {
  try {
    const { keyword, vai_tro_id, trang_thai } = req.query;
    const conditions = [];
    const values = [];

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR nv.id ILIKE $${values.length} OR nd.so_dien_thoai ILIKE $${values.length})`);
    }
    if (vai_tro_id && String(vai_tro_id).trim() !== '') {
      const vtRaw = String(vai_tro_id).trim();
      const normalizedVt = /^[1-6]$/.test(vtRaw) ? `VT0${vtRaw}` : vtRaw;
      values.push(normalizedVt);
      conditions.push(`tk.vai_tro_id = $${values.length}`);
    }
    if (trang_thai && trang_thai.trim() !== '') {
      values.push(trang_thai.trim());
      conditions.push(`nv.trang_thai = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        nv.id, nv.id AS ma_nhan_vien, nv.ngay_vao_lam, nv.trang_thai,
        nv.luong_co_ban, nv.he_so_luong, nv.bang_cap,
        nd.ho_ten, nd.ngay_sinh, nd.so_dien_thoai, nd.email,
        tk.username, tk.trang_thai AS trang_thai_tai_khoan,
        vt.id AS vai_tro_id, vt.ten_vai_tro
      FROM nhan_vien nv
      JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
      LEFT JOIN tai_khoan tk ON nd.tai_khoan_id = tk.id
      LEFT JOIN vai_tro vt ON tk.vai_tro_id = vt.id
      ${whereClause}
      ORDER BY nv.id DESC
    `;

    const result = await pool.query(query, values);
    return ok(res, result.rows, 'Lấy danh sách nhân viên thành công.');
  } catch (err) {
    next(err);
  }
};

const createNhanVien = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      username, password, vai_tro_id,
      ho_ten, ngay_sinh, so_dien_thoai, email,
      ngay_vao_lam, luong_co_ban, he_so_luong, bang_cap,
    } = req.body;

    if (!username || !password || !vai_tro_id || !ho_ten) {
      return fail(res, 'Vui lòng nhập đủ username, password, vai trò và họ tên nhân viên.', 400);
    }

    const vtRaw = String(vai_tro_id).trim();
    const roleId = /^[1-5]$/.test(vtRaw) ? `VT0${vtRaw}` : vtRaw;
    if (!['VT01', 'VT02', 'VT03', 'VT04', 'VT05'].includes(roleId)) {
      return fail(res, 'Vai trò nhân viên không hợp lệ (chỉ nhận từ VT01 đến VT05).', 400);
    }

    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(password, 10);
    const tkRes = await client.query(
      `INSERT INTO tai_khoan (vai_tro_id, username, password_hash, trang_thai)
       VALUES ($1, $2, $3, 'Hoạt động')
       RETURNING id`,
      [roleId, username.trim(), passwordHash]
    );
    const taiKhoanId = tkRes.rows[0].id;

    const ndRes = await client.query(
      `INSERT INTO nguoi_dung (tai_khoan_id, ho_ten, ngay_sinh, so_dien_thoai, email) 
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [taiKhoanId, ho_ten.trim(), ngay_sinh || null, so_dien_thoai?.trim() || null, email?.trim() || null]
    );
    const nguoiDungId = ndRes.rows[0].id;

    const nvRes = await client.query(
      `INSERT INTO nhan_vien (nguoi_dung_id, ngay_vao_lam, luong_co_ban, he_so_luong, bang_cap)
       VALUES ($1, COALESCE($2, CURRENT_DATE), $3, $4, $5)
       RETURNING *, id AS ma_nhan_vien`,
      [nguoiDungId, ngay_vao_lam || null, luong_co_ban ?? 0, he_so_luong ?? 1.0, bang_cap?.trim() || null]
    );

    await client.query('COMMIT');
    return ok(res, nvRes.rows[0], 'Thêm nhân viên mới thành công.', 201);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return fail(res, 'Tên đăng nhập hoặc email đã tồn tại trên hệ thống.', 409);
    }
    next(err);
  } finally {
    client.release();
  }
};

const updateNhanVien = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const nhanVienId = req.params.id?.trim();
    if (!nhanVienId) {
      return fail(res, 'ID nhân viên không hợp lệ.', 400);
    }

    const {
      ho_ten, ngay_sinh, so_dien_thoai, email,
      trang_thai, luong_co_ban, he_so_luong, bang_cap,
    } = req.body;

    await client.query('BEGIN');

    const nvRes = await client.query(
      `UPDATE nhan_vien
       SET trang_thai = COALESCE($1, trang_thai),
           luong_co_ban = COALESCE($2, luong_co_ban),
           he_so_luong = COALESCE($3, he_so_luong),
           bang_cap = COALESCE($4, bang_cap)
       WHERE id = $5
       RETURNING *, id AS ma_nhan_vien`,
      [trang_thai?.trim() || null, luong_co_ban ?? null, he_so_luong ?? null, bang_cap?.trim() || null, nhanVienId]
    );

    if (nvRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy nhân viên.', 404);
    }

    const nguoiDungId = nvRes.rows[0].nguoi_dung_id;
    const ndRes = await client.query(
      `UPDATE nguoi_dung 
       SET ho_ten = COALESCE($1, ho_ten), 
           ngay_sinh = COALESCE($2, ngay_sinh), 
           so_dien_thoai = COALESCE($3, so_dien_thoai), 
           email = COALESCE($4, email)
       WHERE id = $5
       RETURNING tai_khoan_id`,
      [ho_ten?.trim() || null, ngay_sinh || null, so_dien_thoai?.trim() || null, email?.trim() || null, nguoiDungId]
    );

    // Nếu nhân viên nghỉ việc -> tự động khóa tài khoản đăng nhập
    const taiKhoanId = ndRes.rows[0]?.tai_khoan_id;
    if (trang_thai === 'Đã nghỉ việc' && taiKhoanId) {
      await client.query(`UPDATE tai_khoan SET trang_thai = 'Bị khóa' WHERE id = $1`, [taiKhoanId]);
    }

    await client.query('COMMIT');
    return ok(res, nvRes.rows[0], 'Cập nhật nhân viên thành công.');
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = { getAllNhanVien, createNhanVien, updateNhanVien };