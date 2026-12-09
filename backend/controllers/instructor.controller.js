const instructorModel = require('../models/instructor.model');
const { ok } = require('../utils/response');

exports.listClasses = async (req, res, next) => {
  try {
    const data = await instructorModel.listInstructorClasses(req.user.MaNhanSu);
    return ok(res, 'Lấy danh sách lớp giảng dạy thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.getClassDetail = async (req, res, next) => {
  try {
    const data = await instructorModel.getInstructorClassDetail(req.params.maLop, req.user.MaNhanSu);
    return ok(res, 'Lấy chi tiết lớp giảng dạy thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.getSessionAttendance = async (req, res, next) => {
  try {
    const data = await instructorModel.getSessionAttendance(req.params.maLichHoc, req.user.MaNhanSu);
    return ok(res, 'Lấy danh sách điểm danh buổi học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.saveSessionAttendance = async (req, res, next) => {
  try {
    await instructorModel.saveSessionAttendance(req.params.maLichHoc, req.body.DanhSach, req.user.MaNhanSu);
    return ok(res, 'Lưu điểm danh buổi học thành công');
  } catch (err) {
    next(err);
  }
};

exports.getClassGrades = async (req, res, next) => {
  try {
    const data = await instructorModel.getClassGrades(req.params.maLop, req.user.MaNhanSu);
    return ok(res, 'Lấy bảng điểm đánh giá cuối khóa thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.saveClassGrades = async (req, res, next) => {
  try {
    await instructorModel.saveClassGrades(req.params.maLop, req.body.DanhSach, req.user.MaNhanSu);
    return ok(res, 'Lưu đánh giá kỹ năng cuối khóa thành công');
  } catch (err) {
    next(err);
  }
};
