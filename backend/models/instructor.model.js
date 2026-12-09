const db = require('../config/db');
const { AppError } = require('../utils/response');
const { normalizeSkillScores } = require('../utils/scoring');

// ======================== UC28: XEM LỊCH DẠY & LỚP PHỤ TRÁCH ========================
async function listInstructorClasses(maNhanSu) {
  const { rows } = await db.query(
    `SELECT DISTINCT l.MaLop, l.TenLop, l.LichHocTuan, l.NgayBatDau, l.NgayKetThuc, l.SiSoToiDa, l.TrangThai,
            kh.MaKhoaHoc, kh.TenKhoaHoc, kh.MaLoTrinh, lt.TenLoTrinh,
            p.TenPhong, (l.MaGiangVien = $1) AS LaGiangVienChinh,
            COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai = 'DANG_HOC')::INT AS SiSoHienTai
     FROM lop_hoc l
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     JOIN phong_hoc p ON p.MaPhong = l.MaPhong
     LEFT JOIN ghi_danh gd ON gd.MaLop = l.MaLop
     WHERE l.TrangThai <> 'DA_XOA'
       AND (l.MaGiangVien = $1 OR EXISTS (
         SELECT 1 FROM lich_hoc lh WHERE lh.MaLop = l.MaLop AND lh.MaGiangVienDay = $1
       ))
     GROUP BY l.MaLop, kh.MaKhoaHoc, lt.TenLoTrinh, p.TenPhong
     ORDER BY l.NgayBatDau DESC`,
    [maNhanSu]
  );

  return rows.map((r) => ({
    MaLop: r.malop,
    TenLop: r.tenlop,
    MaKhoaHoc: r.makhoahoc,
    TenKhoaHoc: r.tenkhoahoc,
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    TenPhong: r.tenphong,
    LichHocTuan: r.lichhoctuan,
    NgayBatDau: r.ngaybatdau,
    NgayKetThuc: r.ngayketthuc,
    SiSoToiDa: r.sisotoida,
    SiSoHienTai: r.sisohientai,
    TrangThai: r.trangthai,
    LaGiangVienChinh: r.lagiangvienchinh,
  }));
}

async function getInstructorClassDetail(maLop, maNhanSu) {
  const { rows: clsRows } = await db.query(
    `SELECT l.*, kh.TenKhoaHoc, kh.MaLoTrinh, p.TenPhong
     FROM lop_hoc l
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN phong_hoc p ON p.MaPhong = l.MaPhong
     WHERE l.MaLop = $1 AND l.TrangThai <> 'DA_XOA'`,
    [maLop]
  );
  if (!clsRows[0]) throw new AppError('Không tìm thấy lớp học', 404);

  const isMain = clsRows[0].magiangvien === maNhanSu;
  const { rows: subCheck } = await db.query(
    `SELECT 1 FROM lich_hoc WHERE MaLop = $1 AND MaGiangVienDay = $2 LIMIT 1`,
    [maLop, maNhanSu]
  );
  if (!isMain && subCheck.length === 0) {
    throw new AppError('Bạn không có quyền truy cập lớp học này', 403);
  }

  const [schedRes, studentRes] = await Promise.all([
    db.query(
      `SELECT lh.*, p.TenPhong, ns.HoTen AS TenGiangVienDay
       FROM lich_hoc lh
       JOIN phong_hoc p ON p.MaPhong = lh.MaPhong
       JOIN ho_so_nhan_su ns ON ns.MaNhanSu = lh.MaGiangVienDay
       WHERE lh.MaLop = $1
       ORDER BY lh.BuoiThu ASC`,
      [maLop]
    ),
    db.query(
      `SELECT gd.MaGhiDanh, gd.TrangThai AS TrangThaiGhiDanh, gd.NgayGhiDanh,
              hv.MaHocVien, hv.HoTen, hv.SoDienThoai, hv.Email
       FROM ghi_danh gd
       JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
       JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
       WHERE gd.MaLop = $1
       ORDER BY hv.HoTen ASC`,
      [maLop]
    ),
  ]);

  return {
    LopHoc: {
      MaLop: clsRows[0].malop,
      TenLop: clsRows[0].tenlop,
      TenKhoaHoc: clsRows[0].tenkhoahoc,
      MaLoTrinh: clsRows[0].malotrinh,
      TenPhong: clsRows[0].tenphong,
      LichHocTuan: clsRows[0].lichhoctuan,
      TrangThai: clsRows[0].trangthai,
      LaGiangVienChinh: isMain,
    },
    LichHoc: schedRes.rows.map((r) => ({
      MaLichHoc: r.malichhoc,
      BuoiThu: r.buoithu,
      NgayHoc: r.ngayhoc,
      GioBatDau: String(r.giobatdau).slice(0, 5),
      GioKetThuc: String(r.gioketthuc).slice(0, 5),
      TenPhong: r.tenphong,
      MaGiangVienDay: r.magiangvienday,
      TenGiangVienDay: r.tengiangvienday,
      CoTheDiemDanh: r.magiangvienday === maNhanSu && r.loaibuoi !== 'BAO_NGHI',
      LoaiBuoi: r.loaibuoi,
      GhiChu: r.ghichu,
    })),
    HocVien: studentRes.rows.map((s) => ({
      MaGhiDanh: s.maghidanh,
      MaHocVien: s.mahocvien,
      HoTen: s.hoten,
      SoDienThoai: s.sodienthoai,
      Email: s.email,
      NgayGhiDanh: s.ngayghidanh,
      TrangThai: s.trangthaighidanh,
    })),
  };
}

// ======================== UC29: ĐIỂM DANH BUỔI HỌC ========================
async function getSessionAttendance(maLichHoc, maNhanSu) {
  const { rows: lhRows } = await db.query(
    `SELECT lh.*, l.TenLop FROM lich_hoc lh JOIN lop_hoc l ON l.MaLop = lh.MaLop WHERE lh.MaLichHoc = $1`,
    [maLichHoc]
  );
  if (!lhRows[0]) throw new AppError('Không tìm thấy buổi học', 404);
  const lh = lhRows[0];

  if (lh.magiangvienday !== maNhanSu) {
    throw new AppError('Bạn không phải giảng viên đứng lớp buổi học này', 403);
  }

  const { rows } = await db.query(
    `SELECT gd.MaGhiDanh, hv.MaHocVien, hv.HoTen,
            COALESCE(dd.TrangThai, 'CO_MAT') AS TrangThai, dd.GhiChu
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     LEFT JOIN diem_danh dd ON dd.MaGhiDanh = gd.MaGhiDanh AND dd.MaLichHoc = $1
     WHERE gd.MaLop = $2 AND gd.TrangThai IN ('DANG_HOC', 'DA_HOAN_THANH')
     ORDER BY hv.HoTen ASC`,
    [maLichHoc, lh.malop]
  );

  return {
    BuoiHoc: {
      MaLichHoc: lh.malichhoc,
      MaLop: lh.malop,
      TenLop: lh.tenlop,
      BuoiThu: lh.buoithu,
      NgayHoc: lh.ngayhoc,
      LoaiBuoi: lh.loaibuoi,
      BiKhoa: lh.loaibuoi === 'BAO_NGHI',
    },
    DanhSach: rows.map((r) => ({
      MaGhiDanh: r.maghidanh,
      MaHocVien: r.mahocvien,
      HoTen: r.hoten,
      TrangThai: r.trangthai,
      GhiChu: r.ghichu || '',
    })),
  };
}

async function saveSessionAttendance(maLichHoc, records, maNhanSu) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new AppError('Danh sách điểm danh không được để trống', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: lhRows } = await client.query(
      `SELECT MaLichHoc, MaLop, MaGiangVienDay, LoaiBuoi FROM lich_hoc WHERE MaLichHoc = $1`,
      [maLichHoc]
    );
    if (!lhRows[0]) throw new AppError('Không tìm thấy buổi học', 404);
    if (lhRows[0].magiangvienday !== maNhanSu) {
      throw new AppError('Bạn không có quyền điểm danh buổi học này', 403);
    }
    if (lhRows[0].loaibuoi === 'BAO_NGHI') {
      throw new AppError('Buổi học đang ở trạng thái BAO_NGHI, chức năng điểm danh bị khóa', 400);
    }

    const validStatuses = ['CO_MAT', 'VANG_CO_PHEP', 'VANG_KHONG_PHEP', 'DI_TRE'];
    for (const item of records) {
      if (!validStatuses.includes(item.TrangThai)) {
        throw new AppError(`Trạng thái điểm danh không hợp lệ: ${item.TrangThai}`, 400);
      }
      await client.query(
        `INSERT INTO diem_danh (MaLichHoc, MaGhiDanh, TrangThai, GhiChu)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (MaLichHoc, MaGhiDanh)
         DO UPDATE SET TrangThai = EXCLUDED.TrangThai, GhiChu = EXCLUDED.GhiChu`,
        [maLichHoc, item.MaGhiDanh, item.TrangThai, item.GhiChu ? item.GhiChu.trim() : null]
      );
    }
  });
}

// ======================== UC30: ĐÁNH GIÁ KỸ NĂNG CUỐI KHÓA (2 HOẶC 4 KỸ NĂNG) ========================
async function getClassGrades(maLop, maNhanSu) {
  const { rows: clsRows } = await db.query(
    `SELECT l.MaLop, l.TenLop, l.MaGiangVien, kh.MaLoTrinh, kh.TenKhoaHoc
     FROM lop_hoc l
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     WHERE l.MaLop = $1 AND l.TrangThai <> 'DA_XOA'`,
    [maLop]
  );
  if (!clsRows[0]) throw new AppError('Không tìm thấy lớp học', 404);
  if (clsRows[0].magiangvien !== maNhanSu) {
    throw new AppError('Chỉ giảng viên phụ trách chính mới có quyền nhập đánh giá cuối khóa', 403);
  }

  const { rows } = await db.query(
    `SELECT gd.MaGhiDanh, gd.TrangThai AS TrangThaiGhiDanh,
            hv.MaHocVien, hv.HoTen,
            kq.DiemNghe, kq.DiemNoi, kq.DiemDoc, kq.DiemViet, kq.NhanXet,
            COALESCE(kq.KetQua, 'CHUA_XET') AS KetQua, kq.NgayDanhGia
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     LEFT JOIN ket_qua_hoc_tap kq ON kq.MaGhiDanh = gd.MaGhiDanh
     WHERE gd.MaLop = $1 AND gd.TrangThai <> 'DA_THOI_HOC'
     ORDER BY hv.HoTen ASC`,
    [maLop]
  );

  return {
    LopHoc: {
      MaLop: clsRows[0].malop,
      TenLop: clsRows[0].tenlop,
      MaLoTrinh: clsRows[0].malotrinh,
      TenKhoaHoc: clsRows[0].tenkhoahoc,
    },
    DanhSach: rows.map((r) => ({
      MaGhiDanh: r.maghidanh,
      MaHocVien: r.mahocvien,
      HoTen: r.hoten,
      DiemNghe: r.diemnghe !== null ? Number(r.diemnghe) : null,
      DiemNoi: r.diemnoi !== null ? Number(r.diemnoi) : null,
      DiemDoc: r.diemdoc !== null ? Number(r.diemdoc) : null,
      DiemViet: r.diemviet !== null ? Number(r.diemviet) : null,
      NhanXet: r.nhanxet || '',
      KetQua: r.ketqua,
      NgayDanhGia: r.ngaydanhgia,
    })),
  };
}

async function saveClassGrades(maLop, grades, maNhanSu) {
  if (!Array.isArray(grades) || grades.length === 0) {
    throw new AppError('Danh sách đánh giá không được để trống', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: clsRows } = await client.query(
      `SELECT MaGiangVien FROM lop_hoc WHERE MaLop = $1 AND TrangThai <> 'DA_XOA'`,
      [maLop]
    );
    if (!clsRows[0]) throw new AppError('Không tìm thấy lớp học', 404);
    if (clsRows[0].magiangvien !== maNhanSu) {
      throw new AppError('Bạn không có quyền nhập điểm cho lớp học này', 403);
    }

    for (const item of grades) {
      const scores = normalizeSkillScores(item);
      const ketQua = item.KetQua || 'CHUA_XET';
      if (!['CHUA_XET', 'DAT', 'CHUA_DAT'].includes(ketQua)) {
        throw new AppError(`Xếp loại kết quả không hợp lệ: ${ketQua}`, 400);
      }

      await client.query(
        `INSERT INTO ket_qua_hoc_tap
           (MaGhiDanh, DiemNghe, DiemNoi, DiemDoc, DiemViet, NhanXet, KetQua, NgayDanhGia)
         VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE)
         ON CONFLICT (MaGhiDanh)
         DO UPDATE SET
           DiemNghe = EXCLUDED.DiemNghe,
           DiemNoi = EXCLUDED.DiemNoi,
           DiemDoc = EXCLUDED.DiemDoc,
           DiemViet = EXCLUDED.DiemViet,
           NhanXet = EXCLUDED.NhanXet,
           KetQua = EXCLUDED.KetQua,
           NgayDanhGia = CURRENT_DATE`,
        [
          item.MaGhiDanh,
          scores.DiemNghe,
          scores.DiemNoi,
          scores.DiemDoc,
          scores.DiemViet,
          item.NhanXet ? item.NhanXet.trim() : null,
          ketQua,
        ]
      );

      if (ketQua === 'DAT') {
        await client.query(
          `UPDATE ghi_danh SET TrangThai = 'DA_HOAN_THANH'
           WHERE MaGhiDanh = $1 AND TrangThai = 'DANG_HOC'`,
          [item.MaGhiDanh]
        );
      } else if (ketQua === 'CHUA_DAT') {
        await client.query(
          `UPDATE ghi_danh SET TrangThai = 'DANG_HOC'
           WHERE MaGhiDanh = $1 AND TrangThai = 'DA_HOAN_THANH'`,
          [item.MaGhiDanh]
        );
      }
    }
  });
}

module.exports = {
  listInstructorClasses,
  getInstructorClassDetail,
  getSessionAttendance,
  saveSessionAttendance,
  getClassGrades,
  saveClassGrades,
};
