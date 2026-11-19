const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (typeof username !== 'string' || typeof password !== 'string') {
      return fail(res, 'Dữ liệu đầu vào không hợp lệ.', 400);
    }

    const cleanUsername = username.trim();

    if (!cleanUsername || !password) {
      return fail(res, 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.', 400);
    }

    if (cleanUsername.length > 100 || !/^[a-zA-Z0-9_@.-]+$/.test(cleanUsername)) {
      return fail(res, 'Tên đăng nhập không hợp lệ.', 400);
    }

    const query = `
      SELECT 
        tk.id AS tai_khoan_id,
        tk.username,
        tk.password_hash,
        tk.trang_thai AS trang_thai_tai_khoan,
        vt.id AS vai_tro_id,
        vt.ten_vai_tro,
        nd.id AS nguoi_dung_id,
        nd.ho_ten,
        nd.email,
        nd.so_dien_thoai,
        nv.id AS nhan_vien_id,
        nv.id AS ma_nhan_vien,
        hv.id AS hoc_vien_id,
        hv.id AS ma_hoc_vien
      FROM tai_khoan tk
      JOIN vai_tro vt ON tk.vai_tro_id = vt.id
      LEFT JOIN nguoi_dung nd ON nd.tai_khoan_id = tk.id
      LEFT JOIN nhan_vien nv ON nv.nguoi_dung_id = nd.id
      LEFT JOIN hoc_vien hv ON hv.nguoi_dung_id = nd.id
      WHERE tk.username = $1
    `;

    const result = await pool.query(query, [cleanUsername]);

    if (result.rows.length === 0) {
      return fail(res, 'Tên đăng nhập hoặc mật khẩu không chính xác.', 401);
    }

    const user = result.rows[0];

    if (user.trang_thai_tai_khoan !== 'Hoạt động') {
      return fail(res, 'Tài khoản đã bị khóa hoặc ngừng hoạt động.', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return fail(res, 'Tên đăng nhập hoặc mật khẩu không chính xác.', 401);
    }

    const payload = {
      id: user.tai_khoan_id,
      tai_khoan_id: user.tai_khoan_id,
      username: user.username,
      vai_tro_id: user.vai_tro_id,
      vai_tro: user.ten_vai_tro,
      ten_vai_tro: user.ten_vai_tro,
      nguoi_dung_id: user.nguoi_dung_id || null,
      nhan_vien_id: user.nhan_vien_id || null,
      hoc_vien_id: user.hoc_vien_id || null,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });

    return ok(
      res,
      {
        token,
        user: {
          ...payload,
          ho_ten: user.ho_ten,
          email: user.email,
          so_dien_thoai: user.so_dien_thoai,
          ma_nhan_vien: user.ma_nhan_vien || null,
          ma_hoc_vien: user.ma_hoc_vien || null,
        },
      },
      'Đăng nhập thành công.'
    );
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const rawId = req.user?.tai_khoan_id || req.user?.id;
    const taiKhoanId = rawId ? String(rawId).trim() : '';

    if (!taiKhoanId) {
      return fail(res, 'Định danh tài khoản không hợp lệ.', 400);
    }

    const query = `
      SELECT 
        tk.id AS tai_khoan_id,
        tk.username,
        vt.id AS vai_tro_id,
        vt.ten_vai_tro AS vai_tro,
        vt.ten_vai_tro,
        nd.id AS nguoi_dung_id,
        nd.ho_ten,
        nd.ngay_sinh,
        nd.so_dien_thoai,
        nd.email,
        nv.id AS nhan_vien_id,
        nv.id AS ma_nhan_vien,
        nv.ngay_vao_lam,
        nv.trang_thai AS trang_thai_nhan_vien,
        hv.id AS hoc_vien_id,
        hv.id AS ma_hoc_vien,
        hv.nguoi_giam_ho,
        hv.sdt_giam_ho
      FROM tai_khoan tk
      JOIN vai_tro vt ON tk.vai_tro_id = vt.id
      LEFT JOIN nguoi_dung nd ON nd.tai_khoan_id = tk.id
      LEFT JOIN nhan_vien nv ON nv.nguoi_dung_id = nd.id
      LEFT JOIN hoc_vien hv ON hv.nguoi_dung_id = nd.id
      WHERE tk.id = $1
    `;

    const result = await pool.query(query, [taiKhoanId]);

    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy thông tin người dùng.', 404);
    }

    return ok(res, result.rows[0], 'Lấy thông tin cá nhân thành công.');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  getMe,
};