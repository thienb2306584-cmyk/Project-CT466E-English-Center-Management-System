const db = require('../config/db');
const { AppError } = require('../utils/response');
const { generateId, PREFIXES } = require('../utils/idGenerator');

// ======================== UC25: THU HỌC PHÍ ========================
async function listPendingTuitions({ search = '' } = {}) {
  const params = [];
  const where = [`dk.TrangThaiHocPhi = 'CHUA_DONG'`, `dk.TrangThaiHocTap <> 'THOI_HOC'`];
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(dk.MaDangKy ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SoDienThoai ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT dk.MaDangKy, dk.MaHocVien, dk.MaLoTrinh, dk.ThuTuKhoaBatDau, dk.TongHocPhi,
            dk.TrangThaiHocPhi, dk.TrangThaiHocTap, dk.NgayDangKy,
            hv.HoTen AS TenHocVien, hv.SoDienThoai,
            lt.TenLoTrinh, kh.TenKhoaHoc AS TenKhoaBatDau
     FROM dang_ky_lo_trinh dk
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     JOIN khoa_hoc kh ON kh.MaLoTrinh = dk.MaLoTrinh AND kh.ThuTu = dk.ThuTuKhoaBatDau
     WHERE ${where.join(' AND ')}
     ORDER BY dk.NgayDangKy DESC`,
    params
  );

  return rows.map((r) => ({
    MaDangKy: r.madangky,
    MaHocVien: r.mahocvien,
    TenHocVien: r.tenhocvien,
    SoDienThoai: r.sodienthoai,
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    ThuTuKhoaBatDau: r.thutukhoabatdau,
    TenKhoaBatDau: r.tenkhoabatdau,
    TongHocPhi: Number(r.tonghocphi),
    TrangThaiHocPhi: r.trangthaihocphi,
    TrangThaiHocTap: r.trangthaihoctap,
    NgayDangKy: r.ngaydangky,
    SoBienLaiGoiY: generateId(PREFIXES.BIEN_LAI),
  }));
}

async function collectTuition({ MaDangKy, SoBienLai, HinhThuc, LyDo }, maNhanVien) {
  if (!MaDangKy) throw new AppError('Vui lòng chọn hồ sơ đăng ký lộ trình', 400);
  const receipt = String(SoBienLai || '').trim() || generateId(PREFIXES.BIEN_LAI);
  const method = HinhThuc || 'CHUYEN_KHOAN';
  if (!['TIEN_MAT', 'CHUYEN_KHOAN'].includes(method)) {
    throw new AppError('Hình thức thanh toán không hợp lệ', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: regRows } = await client.query(
      `SELECT MaDangKy, TongHocPhi, TrangThaiHocPhi, TrangThaiHocTap
       FROM dang_ky_lo_trinh WHERE MaDangKy = $1 FOR UPDATE`,
      [MaDangKy]
    );
    if (!regRows[0]) throw new AppError('Không tìm thấy hồ sơ đăng ký lộ trình', 404);
    if (regRows[0].trangthaihocphi !== 'CHUA_DONG') {
      throw new AppError('Hồ sơ này đã thu học phí hoặc đã hoàn trả trước đó', 400);
    }

    const { rows: dupReceipt } = await client.query(
      `SELECT 1 FROM giao_dich_tai_chinh WHERE SoBienLai = $1`,
      [receipt]
    );
    if (dupReceipt.length > 0) {
      throw new AppError(`Số biên lai ${receipt} đã tồn tại trong hệ thống`, 409);
    }

    const maGiaoDich = generateId(PREFIXES.GIAO_DICH);
    const amount = Number(regRows[0].tonghocphi);
    if (amount <= 0) throw new AppError('Số tiền học phí phải lớn hơn 0', 400);

    await client.query(
      `INSERT INTO giao_dich_tai_chinh
         (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo)
       VALUES ($1, $2, $3, NULL, 'THU_HOC_PHI', $4, $5, $6, $7)`,
      [
        maGiaoDich,
        MaDangKy,
        maNhanVien,
        amount,
        method,
        receipt,
        LyDo ? LyDo.trim() : 'Thu học phí trọn gói lộ trình',
      ]
    );

    await client.query(
      `UPDATE dang_ky_lo_trinh SET TrangThaiHocPhi = 'DA_DONG_DU' WHERE MaDangKy = $1`,
      [MaDangKy]
    );

    return {
      MaGiaoDich: maGiaoDich,
      MaDangKy,
      SoTien: amount,
      HinhThuc: method,
      SoBienLai: receipt,
    };
  });
}

// ======================== UC26: HOÀN HỌC PHÍ & BÚT TOÁN ĐIỀU CHỈNH ========================
async function listRefundEligible() {
  const { rows } = await db.query(
    `SELECT d.MaDon, d.MaDangKy, d.LyDo AS LyDoThoiHoc, d.NgayGui, d.NgayDuyet,
            dk.MaHocVien, dk.MaLoTrinh, dk.TongHocPhi, dk.TrangThaiHocPhi,
            hv.HoTen AS TenHocVien, hv.SoDienThoai, lt.TenLoTrinh
     FROM don_thoi_hoc d
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = d.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE d.TrangThai = 'DA_DUYET' AND dk.TrangThaiHocPhi = 'DA_DONG_DU'
     ORDER BY d.NgayDuyet DESC`
  );

  return rows.map((r) => ({
    MaDon: r.madon,
    MaDangKy: r.madangky,
    MaHocVien: r.mahocvien,
    TenHocVien: r.tenhocvien,
    SoDienThoai: r.sodienthoai,
    TenLoTrinh: r.tenlotrinh,
    TongHocPhi: Number(r.tonghocphi),
    LyDoThoiHoc: r.lydothoihoc,
    NgayDuyet: r.ngayduyet,
  }));
}

async function calculateRefundPreview(maDangKy) {
  const { rows: cfgRows } = await db.query(
    `SELECT GiaTri FROM cau_hinh_he_thong WHERE MaCauHinh = 'TY_LE_HOAN_PHI'`
  );
  const refundRate = Math.max(0, Math.min(100, Number(cfgRows[0]?.giatri ?? 100)));

  const { rows: regRows } = await db.query(
    `SELECT dk.*, d.MaDon, d.NgayDuyet, d.TrangThai AS TrangThaiDon,
            hv.HoTen AS TenHocVien, lt.TenLoTrinh
     FROM dang_ky_lo_trinh dk
     JOIN don_thoi_hoc d ON d.MaDangKy = dk.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaDangKy = $1`,
    [maDangKy]
  );
  if (!regRows[0]) throw new AppError('Không tìm thấy hồ sơ hoặc đơn thôi học tương ứng', 404);
  const reg = regRows[0];

  if (reg.trangthaidon !== 'DA_DUYET') {
    throw new AppError('Đơn thôi học chưa được Đào tạo phê duyệt', 400);
  }
  if (reg.trangthaihocphi !== 'DA_DONG_DU') {
    throw new AppError('Hồ sơ không ở trạng thái đã đóng đủ học phí để hoàn trả', 400);
  }

  const { rows: courses } = await db.query(
    `SELECT MaKhoaHoc, TenKhoaHoc, ThuTu, TongSoBuoi, HocPhi
     FROM khoa_hoc
     WHERE MaLoTrinh = $1 AND ThuTu >= $2 AND TrangThai <> 'DA_XOA'
     ORDER BY ThuTu ASC`,
    [reg.malotrinh, reg.thutukhoabatdau]
  );

  const { rows: enrolls } = await db.query(
    `SELECT gd.MaGhiDanh, gd.MaLop, gd.TrangThai, l.MaKhoaHoc, l.TenLop
     FROM ghi_danh gd
     JOIN lop_hoc l ON l.MaLop = gd.MaLop
     WHERE gd.MaDangKy = $1`,
    [maDangKy]
  );

  const enrollByCourse = {};
  for (const e of enrolls) {
    enrollByCourse[e.makhoahoc] = e;
  }

  let tongTienChuaHoc = 0;
  const chiTietKhoa = [];

  for (const c of courses) {
    const donGiaBuoi = Number(c.hocphi) / Number(c.tongsobuoi);
    const enrolled = enrollByCourse[c.makhoahoc];
    let soBuoiChuaHoc = 0;
    let ghiChuTinh = '';

    if (enrolled) {
      if (enrolled.trangthai === 'DA_HOAN_THANH') {
        soBuoiChuaHoc = 0;
        ghiChuTinh = `Đã hoàn thành lớp ${enrolled.tenlop}`;
      } else {
        const { rows: cntRows } = await db.query(
          `SELECT COUNT(*)::INT AS cnt
           FROM lich_hoc
           WHERE MaLop = $1 AND NgayHoc > $2::DATE AND LoaiBuoi <> 'BAO_NGHI'`,
          [enrolled.malop, reg.ngayduyet]
        );
        soBuoiChuaHoc = cntRows[0].cnt;
        ghiChuTinh = `Khóa đang học (${enrolled.tenlop}): ${soBuoiChuaHoc} buổi sau ngày duyệt`;
      }
    } else {
      soBuoiChuaHoc = Number(c.tongsobuoi);
      ghiChuTinh = `Khóa chưa học: toàn bộ ${soBuoiChuaHoc} buổi`;
    }

    const tienChuaHoc = soBuoiChuaHoc * donGiaBuoi;
    tongTienChuaHoc += tienChuaHoc;

    chiTietKhoa.push({
      MaKhoaHoc: c.makhoahoc,
      TenKhoaHoc: c.tenkhoahoc,
      ThuTu: c.thutu,
      HocPhi: Number(c.hocphi),
      TongSoBuoi: Number(c.tongsobuoi),
      DonGiaBuoi: Math.round(donGiaBuoi),
      SoBuoiChuaHoc: soBuoiChuaHoc,
      TienChuaHoc: Math.round(tienChuaHoc),
      GhiChu: ghiChuTinh,
    });
  }

  const soTienHoan = Math.round(tongTienChuaHoc * (refundRate / 100));

  return {
    MaDangKy: reg.madangky,
    MaDon: reg.madon,
    TenHocVien: reg.tenhocvien,
    TenLoTrinh: reg.tenlotrinh,
    NgayDuyet: reg.ngayduyet,
    TyLeHoanPhi: refundRate,
    TongTienChuaHoc: Math.round(tongTienChuaHoc),
    SoTienHoan: soTienHoan,
    ChiTietKhoa: chiTietKhoa,
    SoBienLaiGoiY: generateId(PREFIXES.BIEN_LAI),
  };
}

async function processRefund({ MaDangKy, SoBienLai, HinhThuc, LyDo }, maNhanVien) {
  if (!MaDangKy) throw new AppError('Vui lòng chọn hồ sơ cần hoàn học phí', 400);
  if (!LyDo || !String(LyDo).trim()) throw new AppError('Vui lòng nhập lý do hoàn học phí', 400);
  const receipt = String(SoBienLai || '').trim() || generateId(PREFIXES.BIEN_LAI);
  const method = HinhThuc || 'CHUYEN_KHOAN';

  const preview = await calculateRefundPreview(MaDangKy);
  if (preview.SoTienHoan <= 0) {
    throw new AppError('Không còn số buổi chưa học hợp lệ để hoàn tiền (số tiền hoàn = 0)', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: regRows } = await client.query(
      `SELECT TrangThaiHocPhi FROM dang_ky_lo_trinh WHERE MaDangKy = $1 FOR UPDATE`,
      [MaDangKy]
    );
    if (!regRows[0] || regRows[0].trangthaihocphi !== 'DA_DONG_DU') {
      throw new AppError('Hồ sơ không hợp lệ để hoàn học phí', 400);
    }

    const { rows: origRows } = await client.query(
      `SELECT MaGiaoDich FROM giao_dich_tai_chinh
       WHERE MaDangKy = $1 AND LoaiGiaoDich = 'THU_HOC_PHI'
       ORDER BY NgayGiaoDich ASC LIMIT 1`,
      [MaDangKy]
    );
    if (!origRows[0]) throw new AppError('Không tìm thấy giao dịch thu học phí gốc', 404);

    const { rows: dupReceipt } = await client.query(
      `SELECT 1 FROM giao_dich_tai_chinh WHERE SoBienLai = $1`,
      [receipt]
    );
    if (dupReceipt.length > 0) throw new AppError(`Số biên lai ${receipt} đã tồn tại`, 409);

    const maGiaoDich = generateId(PREFIXES.GIAO_DICH);
    await client.query(
      `INSERT INTO giao_dich_tai_chinh
         (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo)
       VALUES ($1, $2, $3, $4, 'HOAN_HOC_PHI', $5, $6, $7, $8)`,
      [maGiaoDich, MaDangKy, maNhanVien, origRows[0].magiaodich, preview.SoTienHoan, method, receipt, LyDo.trim()]
    );

    await client.query(
      `UPDATE dang_ky_lo_trinh SET TrangThaiHocPhi = 'DA_HOAN_HOC_PHI' WHERE MaDangKy = $1`,
      [MaDangKy]
    );

    return {
      MaGiaoDich: maGiaoDich,
      MaDangKy,
      MaGiaoDichGoc: origRows[0].magiaodich,
      SoTien: preview.SoTienHoan,
      SoBienLai: receipt,
    };
  });
}

async function createAdjustment({ MaGiaoDichGoc, SoTien, HinhThuc, SoBienLai, LyDo }, maNhanVien) {
  if (!MaGiaoDichGoc) throw new AppError('Vui lòng chọn giao dịch gốc cần điều chỉnh', 400);
  const amount = Number(SoTien);
  if (Number.isNaN(amount) || amount === 0) {
    throw new AppError('Số tiền điều chỉnh phải khác 0 (dương: thu thêm, âm: giảm/chi thêm)', 400);
  }
  if (!LyDo || !String(LyDo).trim()) throw new AppError('Bắt buộc nhập lý do lập bút toán điều chỉnh', 400);

  const receipt = String(SoBienLai || '').trim() || generateId(PREFIXES.BIEN_LAI);
  const method = HinhThuc || 'CHUYEN_KHOAN';

  return db.withTransaction(async (client) => {
    const { rows: origRows } = await client.query(
      `SELECT MaGiaoDich, MaDangKy FROM giao_dich_tai_chinh WHERE MaGiaoDich = $1`,
      [MaGiaoDichGoc]
    );
    if (!origRows[0]) throw new AppError('Không tìm thấy giao dịch gốc', 404);

    const { rows: dup } = await client.query(
      `SELECT 1 FROM giao_dich_tai_chinh WHERE SoBienLai = $1`,
      [receipt]
    );
    if (dup.length > 0) throw new AppError(`Số biên lai ${receipt} đã tồn tại`, 409);

    const maGiaoDich = generateId(PREFIXES.GIAO_DICH);
    await client.query(
      `INSERT INTO giao_dich_tai_chinh
         (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo)
       VALUES ($1, $2, $3, $4, 'DIEU_CHINH', $5, $6, $7, $8)`,
      [maGiaoDich, origRows[0].madangky, maNhanVien, MaGiaoDichGoc, Math.round(amount), method, receipt, LyDo.trim()]
    );

    return {
      MaGiaoDich: maGiaoDich,
      MaGiaoDichGoc,
      SoTien: Math.round(amount),
      SoBienLai: receipt,
    };
  });
}

async function listTransactions({ search = '', loaiGiaoDich = '' } = {}) {
  const params = [];
  const where = ['1=1'];
  if (loaiGiaoDich) {
    params.push(loaiGiaoDich);
    where.push(`tx.LoaiGiaoDich = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(tx.MaGiaoDich ILIKE $${idx} OR tx.SoBienLai ILIKE $${idx} OR hv.HoTen ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT tx.*, hv.HoTen AS TenHocVien, hv.MaHocVien, ns.HoTen AS TenNhanVien
     FROM giao_dich_tai_chinh tx
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = tx.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = tx.MaNhanVien
     WHERE ${where.join(' AND ')}
     ORDER BY tx.NgayGiaoDich DESC`,
    params
  );

  return rows.map((r) => ({
    MaGiaoDich: r.magiaodich,
    MaDangKy: r.madangky,
    MaHocVien: r.mahocvien,
    TenHocVien: r.tenhocvien,
    MaNhanVien: r.manhanvien,
    TenNhanVien: r.tennhanvien,
    MaGiaoDichGoc: r.magiaodichgoc,
    LoaiGiaoDich: r.loaigiaodich,
    SoTien: Number(r.sotien),
    HinhThuc: r.hinhthuc,
    SoBienLai: r.sobienlai,
    LyDo: r.lydo,
    NgayGiaoDich: r.ngaygiaodich,
  }));
}

// ======================== UC27: THỐNG KÊ DOANH THU ========================
async function getRevenueReport({ ky = 'thang', tuNgay = '', denNgay = '' } = {}) {
  const params = [];
  const where = ['1=1'];
  if (tuNgay) {
    params.push(tuNgay);
    where.push(`tx.NgayGiaoDich::DATE >= $${params.length}::DATE`);
  }
  if (denNgay) {
    params.push(denNgay);
    where.push(`tx.NgayGiaoDich::DATE <= $${params.length}::DATE`);
  }

  const groupFormatMap = {
    ngay: `TO_CHAR(tx.NgayGiaoDich, 'YYYY-MM-DD')`,
    thang: `TO_CHAR(tx.NgayGiaoDich, 'YYYY-MM')`,
    quy: `TO_CHAR(tx.NgayGiaoDich, 'YYYY-"Q"Q')`,
    nam: `TO_CHAR(tx.NgayGiaoDich, 'YYYY')`,
  };
  const groupExpr = groupFormatMap[ky] || groupFormatMap.thang;

  const [seriesRes, txRes] = await Promise.all([
    db.query(
      `SELECT ${groupExpr} AS Ky,
              COALESCE(SUM(CASE WHEN tx.LoaiGiaoDich = 'THU_HOC_PHI' THEN tx.SoTien ELSE 0 END), 0)::BIGINT AS TongThu,
              COALESCE(SUM(CASE WHEN tx.LoaiGiaoDich = 'HOAN_HOC_PHI' THEN tx.SoTien ELSE 0 END), 0)::BIGINT AS TongHoan,
              COALESCE(SUM(CASE WHEN tx.LoaiGiaoDich = 'DIEU_CHINH' THEN tx.SoTien ELSE 0 END), 0)::BIGINT AS TongDieuChinh
       FROM giao_dich_tai_chinh tx
       WHERE ${where.join(' AND ')}
       GROUP BY ${groupExpr}
       ORDER BY Ky ASC`,
      params
    ),
    db.query(
      `SELECT tx.*, hv.HoTen AS TenHocVien, hv.MaHocVien, ns.HoTen AS TenNhanVien, lt.TenLoTrinh
       FROM giao_dich_tai_chinh tx
       JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = tx.MaDangKy
       JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
       JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
       JOIN ho_so_nhan_su ns ON ns.MaNhanSu = tx.MaNhanVien
       WHERE ${where.join(' AND ')}
       ORDER BY tx.NgayGiaoDich DESC`,
      params
    ),
  ]);

  let tongThu = 0;
  let tongHoan = 0;
  let tongDieuChinh = 0;

  const bieuDo = seriesRes.rows.map((r) => {
    const thu = Number(r.tongthu);
    const hoan = Number(r.tonghoan);
    const dc = Number(r.tongdieuchinh);
    tongThu += thu;
    tongHoan += hoan;
    tongDieuChinh += dc;
    return {
      Ky: r.ky,
      TongThu: thu,
      TongHoan: hoan,
      TongDieuChinh: dc,
      DoanhThuThuan: thu - hoan + dc,
    };
  });

  return {
    TongQuan: {
      TongThu: tongThu,
      TongHoan: tongHoan,
      TongDieuChinh: tongDieuChinh,
      DoanhThuThuan: tongThu - tongHoan + tongDieuChinh,
      SoGiaoDich: txRes.rows.length,
    },
    BieuDo: bieuDo,
    GiaoDich: txRes.rows.map((r) => ({
      MaGiaoDich: r.magiaodich,
      SoBienLai: r.sobienlai,
      MaHocVien: r.mahocvien,
      TenHocVien: r.tenhocvien,
      TenLoTrinh: r.tenlotrinh,
      TenNhanVien: r.tennhanvien,
      LoaiGiaoDich: r.loaigiaodich,
      SoTien: Number(r.sotien),
      HinhThuc: r.hinhthuc,
      MaGiaoDichGoc: r.magiaodichgoc,
      LyDo: r.lydo,
      NgayGiaoDich: r.ngaygiaodich,
    })),
  };
}

module.exports = {
  listPendingTuitions,
  collectTuition,
  listRefundEligible,
  calculateRefundPreview,
  processRefund,
  createAdjustment,
  listTransactions,
  getRevenueReport,
};
