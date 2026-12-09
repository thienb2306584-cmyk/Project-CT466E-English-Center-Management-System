const db = require('../config/db');
const { AppError } = require('../utils/response');
const { generateId, PREFIXES } = require('../utils/idGenerator');

async function getOpenRoadmaps() {
  const { rows: roadmaps } = await db.query(
    `SELECT MaLoTrinh, TenLoTrinh, MoTa, TrangThai
     FROM lo_trinh
     WHERE TrangThai = 'DANG_MO'
     ORDER BY MaLoTrinh ASC`
  );

  const { rows: courses } = await db.query(
    `SELECT MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu,
            TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa, TrangThai
     FROM khoa_hoc
     WHERE TrangThai = 'DANG_MO'
     ORDER BY MaLoTrinh ASC, ThuTu ASC`
  );

  const coursesByRoadmap = {};
  for (const c of courses) {
    if (!coursesByRoadmap[c.malotrinh]) coursesByRoadmap[c.malotrinh] = [];
    coursesByRoadmap[c.malotrinh].push({
      MaKhoaHoc: c.makhoahoc,
      MaLoTrinh: c.malotrinh,
      TenKhoaHoc: c.tenkhoahoc,
      ThuTu: c.thutu,
      DiemDauVaoToiThieu: Number(c.diemdauvaotoithieu),
      TongSoBuoi: c.tongsobuoi,
      SoBuoiTrongTuan: c.sobuoitrongtuan,
      HocPhi: Number(c.hocphi),
      MoTa: c.mota,
      TrangThai: c.trangthai,
    });
  }

  return roadmaps.map((r) => ({
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    MoTa: r.mota,
    TrangThai: r.trangthai,
    KhoaHoc: coursesByRoadmap[r.malotrinh] || [],
  }));
}

async function getCourseDetail(maKhoaHoc) {
  const { rows } = await db.query(
    `SELECT kh.MaKhoaHoc, kh.MaLoTrinh, lt.TenLoTrinh, kh.TenKhoaHoc, kh.ThuTu,
            kh.DiemDauVaoToiThieu, kh.TongSoBuoi, kh.SoBuoiTrongTuan, kh.HocPhi, kh.MoTa, kh.TrangThai
     FROM khoa_hoc kh
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     WHERE kh.MaKhoaHoc = $1 AND kh.TrangThai = 'DANG_MO' AND lt.TrangThai = 'DANG_MO'`,
    [maKhoaHoc]
  );
  if (!rows[0]) {
    throw new AppError('Không tìm thấy khóa học đang mở', 404);
  }
  const c = rows[0];

  const { rows: classes } = await db.query(
    `SELECT l.MaLop, l.TenLop, l.LichHocTuan, l.NgayBatDau, l.NgayKetThuc, l.SiSoToiDa,
            p.TenPhong, ns.HoTen AS TenGiangVien,
            COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai = 'DANG_HOC')::INT AS SiSoHienTai
     FROM lop_hoc l
     JOIN phong_hoc p ON p.MaPhong = l.MaPhong
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = l.MaGiangVien
     LEFT JOIN ghi_danh gd ON gd.MaLop = l.MaLop
     WHERE l.MaKhoaHoc = $1 AND l.TrangThai IN ('SAP_MO', 'DANG_HOC')
     GROUP BY l.MaLop, p.TenPhong, ns.HoTen
     ORDER BY l.NgayBatDau ASC`,
    [maKhoaHoc]
  );

  return {
    MaKhoaHoc: c.makhoahoc,
    MaLoTrinh: c.malotrinh,
    TenLoTrinh: c.tenlotrinh,
    TenKhoaHoc: c.tenkhoahoc,
    ThuTu: c.thutu,
    DiemDauVaoToiThieu: Number(c.diemdauvaotoithieu),
    TongSoBuoi: c.tongsobuoi,
    SoBuoiTrongTuan: c.sobuoitrongtuan,
    HocPhi: Number(c.hocphi),
    MoTa: c.mota,
    LopSapMo: classes.map((cl) => ({
      MaLop: cl.malop,
      TenLop: cl.tenlop,
      LichHocTuan: cl.lichhoctuan,
      NgayBatDau: cl.ngaybatdau,
      NgayKetThuc: cl.ngayketthuc,
      SiSoToiDa: cl.sisotoida,
      SiSoHienTai: cl.sisohientai,
      TenPhong: cl.tenphong,
      TenGiangVien: cl.tengiangvien,
    })),
  };
}

async function createReservation({ HoTen, SoDienThoai, Email, MaKhoaHoc }) {
  if (!HoTen || !String(HoTen).trim()) {
    throw new AppError('Vui lòng nhập họ và tên', 400);
  }
  const phone = String(SoDienThoai || '').trim();
  if (!/^(0|\+84)[0-9]{8,10}$/.test(phone)) {
    throw new AppError('Số điện thoại không hợp lệ (ví dụ: 0901234567)', 400);
  }
  if (Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(Email).trim())) {
    throw new AppError('Địa chỉ email không hợp lệ', 400);
  }
  if (!MaKhoaHoc) {
    throw new AppError('Vui lòng chọn khóa học quan tâm', 400);
  }

  const { rows: courseRows } = await db.query(
    `SELECT kh.MaKhoaHoc, kh.TenKhoaHoc
     FROM khoa_hoc kh
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     WHERE kh.MaKhoaHoc = $1 AND kh.TrangThai = 'DANG_MO' AND lt.TrangThai = 'DANG_MO'`,
    [MaKhoaHoc]
  );
  if (!courseRows[0]) {
    throw new AppError('Khóa học không tồn tại hoặc đã ngừng tuyển sinh', 404);
  }

  const { rows: dupRows } = await db.query(
    `SELECT MaGiuCho, HanKiemTra
     FROM dang_ky_giu_cho
     WHERE SoDienThoai = $1 AND MaKhoaHoc = $2
       AND TrangThai = 'CHO_KIEM_TRA' AND HanKiemTra >= CURRENT_DATE`,
    [phone, MaKhoaHoc]
  );
  if (dupRows.length > 0) {
    throw new AppError(
      `Số điện thoại này đã có phiếu giữ chỗ (${dupRows[0].magiucho}) còn hiệu lực cho khóa học đã chọn`,
      409
    );
  }

  const { rows: cfgRows } = await db.query(
    `SELECT GiaTri FROM cau_hinh_he_thong WHERE MaCauHinh = 'HAN_GIU_CHO_NGAY'`
  );
  const days = Math.max(1, parseInt(cfgRows[0]?.giatri || '7', 10) || 7);

  const maGiuCho = generateId(PREFIXES.GIU_CHO);
  const { rows: inserted } = await db.query(
    `INSERT INTO dang_ky_giu_cho (MaGiuCho, MaKhoaHoc, HoTen, SoDienThoai, Email, HanKiemTra, TrangThai)
     VALUES ($1, $2, $3, $4, $5, CURRENT_DATE + ($6 * INTERVAL '1 day'), 'CHO_KIEM_TRA')
     RETURNING MaGiuCho, MaKhoaHoc, HoTen, SoDienThoai, Email, NgayDangKy, HanKiemTra, TrangThai`,
    [maGiuCho, MaKhoaHoc, HoTen.trim(), phone, Email ? Email.trim() : null, days]
  );

  const r = inserted[0];
  return {
    MaGiuCho: r.magiucho,
    MaKhoaHoc: r.makhoahoc,
    TenKhoaHoc: courseRows[0].tenkhoahoc,
    HoTen: r.hoten,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    NgayDangKy: r.ngaydangky,
    HanKiemTra: r.hankiemtra,
    TrangThai: r.trangthai,
  };
}

module.exports = {
  getOpenRoadmaps,
  getCourseDetail,
  createReservation,
};
