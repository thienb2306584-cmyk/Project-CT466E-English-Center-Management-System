const studentModel = require('../models/student.model');
const { ok, AppError } = require('../utils/response');

function ensureStudentAccess(req) {
  if (!req.user.MaHocVien) {
    throw new AppError('Tài khoản chưa liên kết với hồ sơ học viên', 403);
  }
  if (req.query.maHocVien && req.query.maHocVien !== req.user.MaHocVien) {
    throw new AppError('Bạn không được phép truy cập dữ liệu của học viên khác', 403);
  }
  return req.user.MaHocVien;
}

exports.getOverview = async (req, res, next) => {
  try {
    const maHocVien = ensureStudentAccess(req);
    const data = await studentModel.getStudentLearningOverview(maHocVien);
    return ok(res, 'Lấy thông tin học tập cá nhân thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.listEvaluations = async (req, res, next) => {
  try {
    const maHocVien = ensureStudentAccess(req);
    const data = await studentModel.listStudentEvaluations(maHocVien);
    return ok(res, 'Lấy danh sách phiếu đánh giá thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.submitEvaluation = async (req, res, next) => {
  try {
    const maHocVien = ensureStudentAccess(req);
    const data = await studentModel.submitEvaluation(maHocVien, req.body);
    return ok(res, 'Cảm ơn bạn đã gửi phiếu đánh giá chất lượng giảng dạy!', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.listDropoutRequests = async (req, res, next) => {
  try {
    const maHocVien = ensureStudentAccess(req);
    const data = await studentModel.listStudentDropoutRequests(maHocVien);
    return ok(res, 'Lấy thông tin đơn thôi học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.submitDropoutRequest = async (req, res, next) => {
  try {
    const maHocVien = ensureStudentAccess(req);
    const data = await studentModel.submitDropoutRequest(maHocVien, req.body);
    return ok(res, 'Đã gửi đơn xin thôi học đến bộ phận Đào tạo', data, 201);
  } catch (err) {
    next(err);
  }
};
