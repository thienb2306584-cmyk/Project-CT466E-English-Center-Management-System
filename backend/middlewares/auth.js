const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { fail } = require('../utils/response');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return fail(res, 'Vui lòng đăng nhập để tiếp tục', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { rows } = await db.query(
      `SELECT tk.MaTaiKhoan, tk.MaVaiTro, tk.TenDangNhap, tk.TrangThai,
              ns.MaNhanSu, ns.HoTen AS TenNhanSu,
              hv.MaHocVien, hv.HoTen AS TenHocVien
       FROM tai_khoan tk
       LEFT JOIN ho_so_nhan_su ns ON ns.MaTaiKhoan = tk.MaTaiKhoan
       LEFT JOIN hoc_vien hv ON hv.MaTaiKhoan = tk.MaTaiKhoan
       WHERE tk.MaTaiKhoan = $1`,
      [decoded.MaTaiKhoan]
    );

    if (rows.length === 0) {
      return fail(res, 'Tài khoản không tồn tại', 401);
    }

    const account = rows[0];
    if (account.trangthai !== 'HOAT_DONG') {
      return fail(res, 'Tài khoản đã bị khóa hoặc vô hiệu hóa', 401);
    }

    req.user = {
      MaTaiKhoan: account.mataikhoan,
      MaVaiTro: account.mavaitro,
      TenDangNhap: account.tendangnhap,
      MaNhanSu: account.manhansu || null,
      MaHocVien: account.mahocvien || null,
      HoTen: account.tennhansu || account.tenhocvien || account.tendangnhap,
    };

    return next();
  } catch (err) {
    return fail(res, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 401);
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, 'Chưa xác thực người dùng', 401);
    }
    if (!allowedRoles.includes(req.user.MaVaiTro)) {
      return fail(res, 'Bạn không có quyền thực hiện chức năng này', 403);
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
