const hrModel = require('../models/hr.model');
const { ok } = require('../utils/response');

exports.listStaff = async (req, res, next) => {
  try {
    const data = await hrModel.listStaff(req.query);
    return ok(res, 'Lấy danh sách nhân sự thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createStaff = async (req, res, next) => {
  try {
    const data = await hrModel.createStaff(req.body);
    return ok(res, 'Thêm hồ sơ nhân sự mới thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateStaff = async (req, res, next) => {
  try {
    const data = await hrModel.updateStaff(req.params.maNhanSu, req.body);
    return ok(res, 'Cập nhật hồ sơ nhân sự thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteStaff = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await hrModel.softDeleteStaff(req.params.maNhanSu, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Xóa mềm hồ sơ nhân sự thành công');
  } catch (err) {
    next(err);
  }
};

exports.listAccounts = async (req, res, next) => {
  try {
    const data = await hrModel.listAccounts(req.query);
    return ok(res, 'Lấy danh sách tài khoản thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.listStaffWithoutAccount = async (req, res, next) => {
  try {
    const data = await hrModel.listStaffWithoutAccount();
    return ok(res, 'Lấy danh sách nhân sự chưa có tài khoản thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createAccount = async (req, res, next) => {
  try {
    const data = await hrModel.createStaffAccount(req.body);
    return ok(res, 'Cấp tài khoản nhân sự thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.toggleAccountStatus = async (req, res, next) => {
  try {
    const { TrangThai, LyDo } = req.body;
    const data = await hrModel.toggleAccountStatus(req.params.maTaiKhoan, TrangThai, LyDo, req.user.MaTaiKhoan);
    return ok(res, TrangThai === 'DA_KHOA' ? 'Đã khóa tài khoản thành công' : 'Đã mở khóa tài khoản thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.listConfigs = async (req, res, next) => {
  try {
    const data = await hrModel.listConfigs();
    return ok(res, 'Lấy danh sách cấu hình hệ thống thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.updateConfig = async (req, res, next) => {
  try {
    const { GiaTri, LyDo } = req.body;
    const data = await hrModel.updateConfig(req.params.maCauHinh, GiaTri, LyDo, req.user.MaTaiKhoan);
    return ok(res, 'Cập nhật cấu hình hệ thống thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.listAuditLogs = async (req, res, next) => {
  try {
    const data = await hrModel.listAuditLogs(req.query);
    const msg = data.length === 0 ? 'Không có dữ liệu nhật ký phù hợp' : 'Lấy nhật ký hệ thống thành công';
    return ok(res, msg, data);
  } catch (err) {
    next(err);
  }
};

exports.getEvaluations = async (req, res, next) => {
  try {
    const data = await hrModel.getSavedInstructorEvaluations();
    return ok(res, 'Lấy kết quả phân nhóm giảng viên thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.runKMeans = async (req, res, next) => {
  try {
    const data = await hrModel.runInstructorClustering(req.body || {}, req.user.MaNhanSu);
    return ok(res, 'Chạy phân nhóm chất lượng giảng viên K-means thành công', data);
  } catch (err) {
    next(err);
  }
};
