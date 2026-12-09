const ExcelJS = require('exceljs');
const financeModel = require('../models/finance.model');
const { ok, AppError } = require('../utils/response');

exports.listPendingTuitions = async (req, res, next) => {
  try {
    const data = await financeModel.listPendingTuitions(req.query);
    return ok(res, 'Lấy danh sách hồ sơ chờ thu học phí thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.collectTuition = async (req, res, next) => {
  try {
    const data = await financeModel.collectTuition(req.body, req.user.MaNhanSu);
    return ok(res, `Thu học phí thành công! Biên lai: ${data.SoBienLai}`, data, 201);
  } catch (err) {
    next(err);
  }
};

exports.listRefundEligible = async (req, res, next) => {
  try {
    const data = await financeModel.listRefundEligible();
    return ok(res, 'Lấy danh sách hồ sơ đủ điều kiện hoàn học phí thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.previewRefund = async (req, res, next) => {
  try {
    const data = await financeModel.calculateRefundPreview(req.params.maDangKy);
    return ok(res, 'Tính toán số tiền hoàn học phí thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.processRefund = async (req, res, next) => {
  try {
    const data = await financeModel.processRefund(req.body, req.user.MaNhanSu);
    return ok(res, `Hoàn học phí thành công! Số biên lai: ${data.SoBienLai}`, data, 201);
  } catch (err) {
    next(err);
  }
};

exports.createAdjustment = async (req, res, next) => {
  try {
    const data = await financeModel.createAdjustment(req.body, req.user.MaNhanSu);
    return ok(res, `Lập bút toán điều chỉnh thành công! Số biên lai: ${data.SoBienLai}`, data, 201);
  } catch (err) {
    next(err);
  }
};

exports.listTransactions = async (req, res, next) => {
  try {
    const data = await financeModel.listTransactions(req.query);
    return ok(res, 'Lấy lịch sử giao dịch tài chính thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.getRevenueReport = async (req, res, next) => {
  try {
    const data = await financeModel.getRevenueReport(req.query);
    return ok(res, 'Lấy thống kê doanh thu thành công', data);
  } catch (err) {
    next(err);
  }
};

exports.exportRevenueExcel = async (req, res, next) => {
  try {
    const report = await financeModel.getRevenueReport(req.query);
    if (report.GiaoDich.length === 0) {
      throw new AppError('Không có giao dịch tài chính nào trong khoảng thời gian đã chọn để xuất Excel', 400);
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('BaoCaoDoanhThu');

    sheet.mergeCells('A1:I1');
    sheet.getCell('A1').value = 'BÁO CÁO THỐNG KÊ DOANH THU HỌC PHÍ';
    sheet.getCell('A1').font = { bold: true, size: 15 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.addRow([]);
    sheet.addRow(['Tổng thu học phí (VNĐ)', report.TongQuan.TongThu]);
    sheet.addRow(['Tổng hoàn học phí (VNĐ)', report.TongQuan.TongHoan]);
    sheet.addRow(['Bút toán điều chỉnh (VNĐ)', report.TongQuan.TongDieuChinh]);
    sheet.addRow(['Doanh thu thuần (VNĐ)', report.TongQuan.DoanhThuThuan]);
    sheet.addRow([]);

    const headerRow = sheet.addRow([
      'Mã giao dịch',
      'Số biên lai',
      'Ngày giao dịch',
      'Học viên',
      'Lộ trình',
      'Loại giao dịch',
      'Hình thức',
      'Số tiền (VNĐ)',
      'Lý do / Diễn giải',
    ]);
    headerRow.font = { bold: true };

    for (const tx of report.GiaoDich) {
      sheet.addRow([
        tx.MaGiaoDich,
        tx.SoBienLai,
        new Date(tx.NgayGiaoDich).toLocaleString('vi-VN'),
        `${tx.TenHocVien} (${tx.MaHocVien})`,
        tx.TenLoTrinh,
        tx.LoaiGiaoDich,
        tx.HinhThuc,
        tx.SoTien,
        tx.LyDo || '',
      ]);
    }

    sheet.columns.forEach((col) => {
      col.width = 22;
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="BaoCaoDoanhThu.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};
