const publicModel = require('../models/public.model');
const { ok } = require('../utils/response');

exports.getRoadmaps = async (req, res, next) => {
  try {
    const data = await publicModel.getOpenRoadmaps();
    const message = data.length === 0
      ? 'Hiện chưa có khóa học đang tuyển sinh'
      : 'Lấy danh sách lộ trình và khóa học thành công';
    return ok(res, message, data);
  } catch (err) {
    next(err);
  }
};

exports.getCourseDetail = async (req, res, next) => {
  try {
    const data = await publicModel.getCourseDetail(req.params.maKhoaHoc);
    return ok(res, 'Lấy chi tiết khóa học thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.createReservation = async (req, res, next) => {
  try {
    const data = await publicModel.createReservation(req.body);
    return ok(
      res,
      `Đăng ký giữ chỗ thành công! Mã phiếu của bạn là ${data.MaGiuCho}. Vui lòng đến trung tâm kiểm tra đầu vào trước hạn ${String(data.HanKiemTra).slice(0, 10)}.`,
      data,
      201
    );
  } catch (err) {
    next(err);
  }
};
