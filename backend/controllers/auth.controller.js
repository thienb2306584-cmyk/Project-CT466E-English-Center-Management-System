const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authModel = require('../models/auth.model');
const { ok, AppError } = require('../utils/response');

exports.login = async (req, res, next) => {
  try {
    const TenDangNhap = req.body.TenDangNhap ?? req.body.username;
    const MatKhau = req.body.MatKhau ?? req.body.password;

    if (!TenDangNhap || !String(TenDangNhap).trim() || !MatKhau) {
      throw new AppError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu', 400);
    }

    const account = await authModel.findAccountByUsername(String(TenDangNhap).trim());
    if (!account) {
      throw new AppError('Tên đăng nhập hoặc mật khẩu không chính xác', 401);
    }

    if (account.trangthai !== 'HOAT_DONG') {
      throw new AppError('Tài khoản đã bị vô hiệu hóa hoặc khóa truy cập', 403);
    }

    const isMatch = await bcrypt.compare(String(MatKhau), account.matkhau);
    if (!isMatch) {
      throw new AppError('Tên đăng nhập hoặc mật khẩu không chính xác', 401);
    }

    const tokenPayload = {
      MaTaiKhoan: account.mataikhoan,
      MaVaiTro: account.mavaitro,
      TenDangNhap: account.tendangnhap,
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: '1d' });

    const user = {
      MaTaiKhoan: account.mataikhoan,
      MaVaiTro: account.mavaitro,
      TenVaiTro: account.tenvaitro,
      TenDangNhap: account.tendangnhap,
      MaNhanSu: account.manhansu || null,
      MaHocVien: account.mahocvien || null,
      HoTen: account.tennhansu || account.tenhocvien || account.tendangnhap,
    };

    return ok(res, 'Đăng nhập thành công', { token, user });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res) => {
  return ok(res, 'Đăng xuất thành công');
};

exports.getProfile = async (req, res, next) => {
  try {
    const data = await authModel.getProfile(req.user);
    return ok(res, 'Lấy thông tin cá nhân thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const data = await authModel.updateProfile(req.user, req.body);
    return ok(res, 'Cập nhật thông tin cá nhân thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { MatKhauHienTai, MatKhauMoi, XacNhanMatKhau } = req.body;
    if (!MatKhauHienTai || !MatKhauMoi || !XacNhanMatKhau) {
      throw new AppError('Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận', 400);
    }
    if (String(MatKhauMoi).length < 6) {
      throw new AppError('Mật khẩu mới phải có ít nhất 6 ký tự', 400);
    }
    if (MatKhauMoi !== XacNhanMatKhau) {
      throw new AppError('Mật khẩu mới và xác nhận mật khẩu không trùng khớp', 400);
    }

    await authModel.changePassword(req.user.MaTaiKhoan, String(MatKhauHienTai), String(MatKhauMoi));
    return ok(res, 'Đổi mật khẩu thành công');
  } catch (err) {
    next(err);
  }
};

exports.getDashboard = async (req, res, next) => {
  try {
    const data = await authModel.getDashboardSummary(req.user);
    return ok(res, 'Lấy dữ liệu tổng quan thành công', data);
  } catch (err) {
    next(err);
  }
};
