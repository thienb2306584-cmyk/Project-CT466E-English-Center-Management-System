const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllHocVien = async (req, res, next) => {
  try {
    const { keyword } = req.query;
    const conditions = [];
    const values = [];

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(
        `(nd.ho_ten ILIKE $${values.length} OR hv.ma_hoc_vien ILIKE $${values.length} OR nd.so_dien_thoai ILIKE $${values.length} OR hv.nguoi_giam_ho ILIKE $${values.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        hv.id, hv.ma_hoc_vien, hv.nguoi_giam_ho, hv.sdt_giam_ho,
        nd.ho_ten, nd.ngay_sinh, nd.so_dien_thoai, nd.email,
        tk.username, tk.trang_thai AS trang_thai_tai_khoan
      FROM hoc_vien hv
      JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
      LEFT JOIN tai_khoan tk ON nd.tai_khoan_id = tk.id
      ${whereClause}
      ORDER BY hv.id DESC
    `;

    const result = await pool.query(query, values);
    return ok(res, result.rows, 'Lấy danh sách học viên thành công.');
  } catch (err) {
    next(err);
  }
};

const createHocVien = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      username, password,
      ho_ten, ngay_sinh, so_dien_thoai, email,
      ma_hoc_vien, nguoi_giam_ho, sdt_giam_ho,
    } = req.body;

    if (!ho_ten || !ma_hoc_vien) {
      return fail(res, 'Vui lòng nhập đủ họ tên và mã học viên.', 400);
    }

    await client.query('BEGIN');

    let taiKhoanId = null;
    if (username && password) {
      const passwordHash = await bcrypt.hash(password, 10);
      const tkRes = await client.query(
        `INSERT INTO tai_khoan (vai_tro_id, username, password_hash, trang_thai)
         VALUES (6, $1, $2, 'Hoạt động')
         RETURNING id`,
        [username.trim(), passwordHash]
      );
      taiKhoanId = tkRes.rows[0].id;
    }

    const ndRes = await client.query(
      `INSERT INTO nguoi_dung (tai_khoan_id, ho_ten, ngay_sinh, so_dien_thoai, email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        taiKhoanId,
        ho_ten.trim(),
        ngay_sinh || null,
        so_dien_thoai?.trim() || null,
        email?.trim() || null,
      ]
    );
    const nguoiDungId = ndRes.rows[0].id;

    const hvRes = await client.query(
      `INSERT INTO hoc_vien (nguoi_dung_id, ma_hoc_vien, nguoi_giam_ho, sdt_giam_ho)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        nguoiDungId,
        ma_hoc_vien.trim(),
        nguoi_giam_ho?.trim() || null,
        sdt_giam_ho?.trim() || null,
      ]
    );

    await client.query('COMMIT');
    return ok(res, hvRes.rows[0], 'Thêm học viên thành công.', 201);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const updateHocVien = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const hocVienId = Number(req.params.id);
    if (!Number.isInteger(hocVienId) || hocVienId <= 0) {
      return fail(res, 'ID học viên không hợp lệ.', 400);
    }

    const {
      ho_ten, ngay_sinh, so_dien_thoai, email,
      nguoi_giam_ho, sdt_giam_ho, trang_thai,
    } = req.body;

    await client.query('BEGIN');

    const hvRes = await client.query(
      `UPDATE hoc_vien
       SET nguoi_giam_ho = COALESCE($1, nguoi_giam_ho),
           sdt_giam_ho = COALESCE($2, sdt_giam_ho)
       WHERE id = $3
       RETURNING *`,
      [
        nguoi_giam_ho?.trim() || null,
        sdt_giam_ho?.trim() || null,
        hocVienId,
      ]
    );

    if (hvRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy học viên.', 404);
    }

    const nguoiDungId = hvRes.rows[0].nguoi_dung_id;

    const ndRes = await client.query(
      `UPDATE nguoi_dung
       SET ho_ten = COALESCE($1, ho_ten),
           ngay_sinh = COALESCE($2, ngay_sinh),
           so_dien_thoai = COALESCE($3, so_dien_thoai),
           email = COALESCE($4, email)
       WHERE id = $5
       RETURNING tai_khoan_id`,
      [
        ho_ten?.trim() || null,
        ngay_sinh || null,
        so_dien_thoai?.trim() || null,
        email?.trim() || null,
        nguoiDungId,
      ]
    );

    const taiKhoanId = ndRes.rows[0]?.tai_khoan_id;
    if (trang_thai && trang_thai.trim() !== '' && taiKhoanId) {
      await client.query(
        `UPDATE tai_khoan SET trang_thai = $1 WHERE id = $2`,
        [trang_thai.trim(), taiKhoanId]
      );
    }

    await client.query('COMMIT');
    return ok(res, hvRes.rows[0], 'Cập nhật học viên thành công.');
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = { getAllHocVien, createHocVien, updateHocVien };