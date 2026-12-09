const trainingModel = require('../models/training.model');
const { ok } = require('../utils/response');

exports.listInstructors = async (req, res, next) => {
  try {
    const data = await trainingModel.listActiveInstructors();
    return ok(res, 'Lấy danh sách giảng viên thành công', data);
  } catch (err) {
    next(err);
  }
};

// UC12: Lộ trình
exports.listRoadmaps = async (req, res, next) => {
  try {
    const data = await trainingModel.listRoadmaps(req.query);
    return ok(res, 'Lấy danh sách lộ trình thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createRoadmap = async (req, res, next) => {
  try {
    const data = await trainingModel.createRoadmap(req.body);
    return ok(res, 'Thêm lộ trình mới thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateRoadmap = async (req, res, next) => {
  try {
    const data = await trainingModel.updateRoadmap(req.params.maLoTrinh, req.body);
    return ok(res, 'Cập nhật lộ trình thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteRoadmap = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await trainingModel.softDeleteRoadmap(req.params.maLoTrinh, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Xóa mềm lộ trình thành công');
  } catch (err) {
    next(err);
  }
};

// UC13: Khóa học
exports.listCourses = async (req, res, next) => {
  try {
    const data = await trainingModel.listCourses(req.query);
    return ok(res, 'Lấy danh sách khóa học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const data = await trainingModel.createCourse(req.body);
    return ok(res, 'Thêm khóa học mới thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const data = await trainingModel.updateCourse(req.params.maKhoaHoc, req.body);
    return ok(res, 'Cập nhật khóa học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await trainingModel.softDeleteCourse(req.params.maKhoaHoc, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Xóa mềm khóa học thành công');
  } catch (err) {
    next(err);
  }
};

// UC15: Phòng học
exports.listRooms = async (req, res, next) => {
  try {
    const data = await trainingModel.listRooms(req.query);
    return ok(res, 'Lấy danh sách phòng học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createRoom = async (req, res, next) => {
  try {
    const data = await trainingModel.createRoom(req.body);
    return ok(res, 'Thêm phòng học mới thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateRoom = async (req, res, next) => {
  try {
    const data = await trainingModel.updateRoom(req.params.maPhong, req.body);
    return ok(res, 'Cập nhật phòng học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteRoom = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await trainingModel.softDeleteRoom(req.params.maPhong, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Xóa mềm phòng học thành công');
  } catch (err) {
    next(err);
  }
};

// UC14: Lớp học
exports.listClasses = async (req, res, next) => {
  try {
    const data = await trainingModel.listClasses(req.query);
    return ok(res, 'Lấy danh sách lớp học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createClass = async (req, res, next) => {
  try {
    const data = await trainingModel.createClass(req.body);
    return ok(res, `Mở lớp học thành công! Đã tự động sinh ${data.SoBuoiDaSinh} buổi học.`, data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateClass = async (req, res, next) => {
  try {
    const data = await trainingModel.updateClass(req.params.maLop, req.body);
    return ok(res, 'Cập nhật lớp học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteClass = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await trainingModel.softDeleteClass(req.params.maLop, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Đã hủy và xóa mềm lớp học thành công');
  } catch (err) {
    next(err);
  }
};

// UC16: Buổi học
exports.listClassSchedules = async (req, res, next) => {
  try {
    const data = await trainingModel.listClassSchedules(req.params.maLop);
    return ok(res, 'Lấy lịch học chi tiết thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.markSessionLeave = async (req, res, next) => {
  try {
    const data = await trainingModel.markSessionLeave(req.params.maLichHoc, req.body.GhiChu);
    return ok(res, 'Đã cập nhật trạng thái báo nghỉ buổi học', data);
  } catch (err) {
    next(err);
  }
};

exports.scheduleMakeupSession = async (req, res, next) => {
  try {
    const data = await trainingModel.scheduleMakeupSession(req.params.maLichHoc, req.body);
    return ok(res, 'Đã xếp lịch dạy bù thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.assignSubstitute = async (req, res, next) => {
  try {
    const data = await trainingModel.assignSubstituteInstructor(req.params.maLichHoc, req.body);
    return ok(res, 'Đã phân công giảng viên dạy thay thành công', data);
  } catch (err) {
    next(err);
  }
};

// UC17: Giữ chỗ
exports.listReservations = async (req, res, next) => {
  try {
    const data = await trainingModel.listReservations(req.query);
    return ok(res, 'Lấy danh sách phiếu giữ chỗ thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.receiveReservation = async (req, res, next) => {
  try {
    const data = await trainingModel.receiveReservation(req.params.maGiuCho);
    if (data.expired) {
      return ok(res, data.message, data);
    }
    return ok(res, 'Tiếp nhận phiếu giữ chỗ thành công', data);
  } catch (err) {
    next(err);
  }
};

// UC18: Học viên
exports.listStudents = async (req, res, next) => {
  try {
    const data = await trainingModel.listStudents(req.query);
    return ok(res, 'Lấy danh sách học viên thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const data = await trainingModel.createStudent(req.body);
    return ok(res, 'Tạo hồ sơ học viên thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const data = await trainingModel.updateStudent(req.params.maHocVien, req.body);
    return ok(res, 'Cập nhật hồ sơ học viên thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const lyDo = req.body?.LyDo || req.query?.lyDo;
    await trainingModel.softDeleteStudent(req.params.maHocVien, lyDo, req.user.MaTaiKhoan);
    return ok(res, 'Xóa mềm hồ sơ học viên thành công');
  } catch (err) {
    next(err);
  }
};

// UC19: Kiểm tra đầu vào
exports.listPlacementTests = async (req, res, next) => {
  try {
    const data = await trainingModel.listPlacementTests(req.query);
    return ok(res, 'Lấy danh sách kết quả kiểm tra đầu vào thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.suggestCourses = async (req, res, next) => {
  try {
    const data = await trainingModel.suggestCoursesForPlacement(req.body);
    return ok(res, 'Tính điểm xét đầu vào và gợi ý khóa học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createPlacementTest = async (req, res, next) => {
  try {
    const data = await trainingModel.createPlacementTest(req.body, req.user.MaNhanSu);
    return ok(res, 'Lưu kết quả kiểm tra đầu vào thành công', data, 201);
  } catch (err) {
    next(err);
  }
};

// UC20: Đăng ký lộ trình
exports.listEnrollments = async (req, res, next) => {
  try {
    const data = await trainingModel.listEnrollments(req.query);
    return ok(res, 'Lấy danh sách đăng ký lộ trình thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.previewEnrollment = async (req, res, next) => {
  try {
    const { maHocVien, maLoTrinh, thuTuChon } = req.query;
    const data = await trainingModel.previewEnrollment(maHocVien, maLoTrinh, thuTuChon);
    return ok(res, 'Tính toán gợi ý khóa bắt đầu và học phí thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createEnrollment = async (req, res, next) => {
  try {
    const data = await trainingModel.createEnrollment(req.body, req.user.MaTaiKhoan);
    return ok(res, 'Tạo hồ sơ đăng ký lộ trình thành công! Chuyển sang chờ Kế toán thu học phí.', data, 201);
  } catch (err) {
    next(err);
  }
};

// UC21: Xếp lớp & Ghi danh
exports.getPlacementInfo = async (req, res, next) => {
  try {
    const data = await trainingModel.getEnrollmentPlacementInfo(req.params.maDangKy);
    return ok(res, 'Lấy thông tin xếp lớp thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.placeStudentInClass = async (req, res, next) => {
  try {
    const data = await trainingModel.placeStudentInClass(req.body);
    const msg = data.taiKhoanMoi
      ? `Xếp lớp thành công và đã cấp tài khoản học viên: ${data.taiKhoanMoi.TenDangNhap} (mật khẩu mặc định: ${data.taiKhoanMoi.MatKhauMacDinh})`
      : 'Xếp lớp và ghi danh học viên thành công';
    return ok(res, msg, data, 201);
  } catch (err) {
    next(err);
  }
};

// UC22: Kết quả cuối lộ trình
exports.recordFinalResult = async (req, res, next) => {
  try {
    const data = await trainingModel.recordFinalRoadmapResult(req.params.maDangKy, req.body.KetQuaTongThe);
    return ok(res, 'Ghi nhận kết quả kiểm tra cuối lộ trình thành công', data);
  } catch (err) {
    next(err);
  }
};

// UC23: Duyệt đơn thôi học
exports.listDropoutRequests = async (req, res, next) => {
  try {
    const data = await trainingModel.listDropoutRequests(req.query);
    return ok(res, 'Lấy danh sách đơn thôi học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.processDropoutRequest = async (req, res, next) => {
  try {
    const data = await trainingModel.processDropoutRequest(req.params.maDon, req.body.TrangThai, req.user.MaNhanSu);
    const msg = data.TrangThai === 'DA_DUYET'
      ? 'Đã phê duyệt đơn thôi học và giải phóng chỗ trong lớp'
      : 'Đã từ chối đơn thôi học';
    return ok(res, msg, data);
  } catch (err) {
    next(err);
  }
};

// UC24: Thống kê đào tạo
exports.getStatistics = async (req, res, next) => {
  try {
    const data = await trainingModel.getTrainingStatistics(req.query);
    const msg = data.ChiTietLop.length === 0
      ? 'Không có dữ liệu thống kê phù hợp'
      : 'Lấy thống kê hiệu quả đào tạo thành công';
    return ok(res, msg, data);
  } catch (err) {
    next(err);
  }
};
