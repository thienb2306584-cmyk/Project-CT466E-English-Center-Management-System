const db = require('../config/db');
const { AppError } = require('../utils/response');
const { generateId, PREFIXES } = require('../utils/idGenerator');

// ======================== UC31: XEM THÔNG TIN HỌC TẬP CÁ NHÂN ========================
async function getStudentLearningOverview(maHocVien) {
  const { rows: hvRows } = await db.query(
    `SELECT MaHocVien, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi
     FROM hoc_vien WHERE MaHocVien = $1`,
    [maHocVien]
  );
  if (!hvRows[0]) throw new AppError('Không tìm thấy hồ sơ học viên', 404);

  const { rows: regRows } = await db.query(
    `SELECT dk.*, lt.TenLoTrinh
     FROM dang_ky_lo_trinh dk
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaHocVien = $1
     ORDER BY dk.NgayDangKy DESC`,
    [maHocVien]
  );

  const { rows: enrollRows } = await db.query(
    `SELECT gd.MaGhiDanh, gd.MaDangKy, gd.MaLop, gd.NgayGhiDanh, gd.TrangThai AS TrangThaiGhiDanh,
            l.TenLop, l.LichHocTuan, l.NgayBatDau, l.NgayKetThuc, l.TrangThai AS TrangThaiLop,
            kh.MaKhoaHoc, kh.TenKhoaHoc, kh.ThuTu, kh.MaLoTrinh,
            ns.HoTen AS TenGiangVien, p.TenPhong,
            kq.DiemNghe, kq.DiemNoi, kq.DiemDoc, kq.DiemViet, kq.NhanXet, kq.KetQua, kq.NgayDanhGia
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     JOIN lop_hoc l ON l.MaLop = gd.MaLop
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = l.MaGiangVien
     JOIN phong_hoc p ON p.MaPhong = l.MaPhong
     LEFT JOIN ket_qua_hoc_tap kq ON kq.MaGhiDanh = gd.MaGhiDanh
     WHERE dk.MaHocVien = $1
     ORDER BY gd.NgayGhiDanh DESC`,
    [maHocVien]
  );

  // Tiến độ các khóa học cho lộ trình gần nhất
  let tienDoLoTrinh = [];
  if (regRows[0]) {
    const activeReg = regRows[0];
    const { rows: courses } = await db.query(
      `SELECT MaKhoaHoc, TenKhoaHoc, ThuTu, TongSoBuoi, HocPhi
       FROM khoa_hoc
       WHERE MaLoTrinh = $1 AND TrangThai <> 'DA_XOA'
       ORDER BY ThuTu ASC`,
      [activeReg.malotrinh]
    );
    tienDoLoTrinh = courses.map((c) => {
      const matched = enrollRows.find((e) => e.madangky === activeReg.madangky && e.makhoahoc === c.makhoahoc);
      let trangThai = 'CHUA_HOC';
      if (Number(c.thutu) < Number(activeReg.thutukhoabatdau)) {
        trangThai = 'MIEN_HOC';
      } else if (matched) {
        trangThai = matched.trangthaighidanh;
      }
      return {
        MaKhoaHoc: c.makhoahoc,
        TenKhoaHoc: c.tenkhoahoc,
        ThuTu: c.thutu,
        TongSoBuoi: c.tongsobuoi,
        TrangThai: trangThai,
        TenLop: matched?.tenlop || null,
        KetQua: matched?.ketqua || null,
      };
    });
  }

  // Lịch học & điểm danh
  const { rows: schedRows } = await db.query(
    `SELECT lh.MaLichHoc, lh.MaLop, l.TenLop, lh.BuoiThu, lh.NgayHoc, lh.GioBatDau, lh.GioKetThuc,
            lh.LoaiBuoi, lh.GhiChu, p.TenPhong, ns.HoTen AS TenGiangVienDay,
            dd.TrangThai AS TrangThaiDiemDanh, dd.GhiChu AS GhiChuDiemDanh
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     JOIN lop_hoc l ON l.MaLop = gd.MaLop
     JOIN lich_hoc lh ON lh.MaLop = l.MaLop
     JOIN phong_hoc p ON p.MaPhong = lh.MaPhong
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = lh.MaGiangVienDay
     LEFT JOIN diem_danh dd ON dd.MaLichHoc = lh.MaLichHoc AND dd.MaGhiDanh = gd.MaGhiDanh
     WHERE dk.MaHocVien = $1
     ORDER BY lh.NgayHoc ASC, lh.GioBatDau ASC`,
    [maHocVien]
  );

  // Lịch sử biên lai học phí
  const { rows: txRows } = await db.query(
    `SELECT tx.MaGiaoDich, tx.LoaiGiaoDich, tx.SoTien, tx.HinhThuc, tx.SoBienLai, tx.LyDo, tx.NgayGiaoDich,
            lt.TenLoTrinh
     FROM giao_dich_tai_chinh tx
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = tx.MaDangKy
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaHocVien = $1
     ORDER BY tx.NgayGiaoDich DESC`,
    [maHocVien]
  );

  return {
    HoSo: {
      MaHocVien: hvRows[0].mahocvien,
      HoTen: hvRows[0].hoten,
      SoDienThoai: hvRows[0].sodienthoai,
      Email: hvRows[0].email,
    },
    DangKyLoTrinh: regRows.map((r) => ({
      MaDangKy: r.madangky,
      MaLoTrinh: r.malotrinh,
      TenLoTrinh: r.tenlotrinh,
      ThuTuKhoaBatDau: r.thutukhoabatdau,
      TongHocPhi: Number(r.tonghocphi),
      TrangThaiHocPhi: r.trangthaihocphi,
      KetQuaTongThe: r.ketquatongthe !== null ? Number(r.ketquatongthe) : null,
      TrangThaiHocTap: r.trangthaihoctap,
      NgayDangKy: r.ngaydangky,
    })),
    TienDoLoTrinh: tienDoLoTrinh,
    LopVaKetQua: enrollRows.map((e) => ({
      MaGhiDanh: e.maghidanh,
      MaLop: e.malop,
      TenLop: e.tenlop,
      TenKhoaHoc: e.tenkhoahoc,
      TenGiangVien: e.tengiangvien,
      TenPhong: e.tenphong,
      LichHocTuan: e.lichhoctuan,
      TrangThaiGhiDanh: e.trangthaighidanh,
      DiemNghe: e.diemnghe !== null ? Number(e.diemnghe) : null,
      DiemNoi: e.diemnoi !== null ? Number(e.diemnoi) : null,
      DiemDoc: e.diemdoc !== null ? Number(e.diemdoc) : null,
      DiemViet: e.diemviet !== null ? Number(e.diemviet) : null,
      NhanXet: e.nhanxet,
      KetQua: e.ketqua || 'CHUA_XET',
      NgayDanhGia: e.ngaydanhgia,
    })),
    LichHocVaDiemDanh: schedRows.map((s) => ({
      MaLichHoc: s.malichhoc,
      MaLop: s.malop,
      TenLop: s.tenlop,
      BuoiThu: s.buoithu,
      NgayHoc: s.ngayhoc,
      GioBatDau: String(s.giobatdau).slice(0, 5),
      GioKetThuc: String(s.gioketthuc).slice(0, 5),
      TenPhong: s.tenphong,
      TenGiangVienDay: s.tengiangvienday,
      LoaiBuoi: s.loaibuoi,
      GhiChu: s.ghichu,
      TrangThaiDiemDanh: s.trangthaidiemdanh || 'CHUA_DIEM_DANH',
      GhiChuDiemDanh: s.ghichudiemdanh,
    })),
    HocPhi: txRows.map((t) => ({
      MaGiaoDich: t.magiaodich,
      TenLoTrinh: t.tenlotrinh,
      LoaiGiaoDich: t.loaigiaodich,
      SoTien: Number(t.sotien),
      HinhThuc: t.hinhthuc,
      SoBienLai: t.sobienlai,
      LyDo: t.lydo,
      NgayGiaoDich: t.ngaygiaodich,
    })),
  };
}

// ======================== UC32: ĐÁNH GIÁ CHẤT LƯỢNG GIẢNG DẠY ========================
async function listStudentEvaluations(maHocVien) {
  const { rows } = await db.query(
    `SELECT gd.MaGhiDanh, l.MaLop, l.TenLop, kh.TenKhoaHoc, ns.HoTen AS TenGiangVien,
            pdg.MaDanhGia, pdg.DiemGiangVien, pdg.DiemChatLuong, pdg.GopY, pdg.NgayGui
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     JOIN lop_hoc l ON l.MaLop = gd.MaLop
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = l.MaGiangVien
     LEFT JOIN phieu_danh_gia pdg ON pdg.MaGhiDanh = gd.MaGhiDanh
     WHERE dk.MaHocVien = $1
     ORDER BY gd.NgayGhiDanh DESC`,
    [maHocVien]
  );

  return rows.map((r) => ({
    MaGhiDanh: r.maghidanh,
    MaLop: r.malop,
    TenLop: r.tenlop,
    TenKhoaHoc: r.tenkhoahoc,
    TenGiangVien: r.tengiangvien,
    DaDanhGia: Boolean(r.madanhgia),
    MaDanhGia: r.madanhgia,
    DiemGiangVien: r.diemgiangvien !== null ? Number(r.diemgiangvien) : null,
    DiemChatLuong: r.diemchatluong !== null ? Number(r.diemchatluong) : null,
    GopY: r.gopy,
    NgayGui: r.ngaygui,
  }));
}

async function submitEvaluation(maHocVien, { MaGhiDanh, DiemGiangVien, DiemChatLuong, GopY }) {
  if (!MaGhiDanh) throw new AppError('Vui lòng chọn lớp học cần đánh giá', 400);
  const dGV = Number(DiemGiangVien);
  const dCL = Number(DiemChatLuong);
  if (Number.isNaN(dGV) || dGV < 1 || dGV > 5 || Number.isNaN(dCL) || dCL < 1 || dCL > 5) {
    throw new AppError('Điểm đánh giá phải nằm trong thang từ 1.0 đến 5.0', 400);
  }

  const { rows: ownRows } = await db.query(
    `SELECT gd.MaGhiDanh
     FROM ghi_danh gd
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy
     WHERE gd.MaGhiDanh = $1 AND dk.MaHocVien = $2`,
    [MaGhiDanh, maHocVien]
  );
  if (!ownRows[0]) {
    throw new AppError('Bạn không có quyền đánh giá lượt ghi danh này', 403);
  }

  const { rows: dup } = await db.query(
    `SELECT 1 FROM phieu_danh_gia WHERE MaGhiDanh = $1`,
    [MaGhiDanh]
  );
  if (dup.length > 0) {
    throw new AppError('Bạn đã gửi phiếu đánh giá cho khóa học này rồi', 409);
  }

  const maDanhGia = generateId(PREFIXES.DANH_GIA);
  const { rows } = await db.query(
    `INSERT INTO phieu_danh_gia (MaDanhGia, MaGhiDanh, DiemGiangVien, DiemChatLuong, GopY)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [maDanhGia, MaGhiDanh, dGV, dCL, GopY ? GopY.trim() : null]
  );
  return {
    MaDanhGia: rows[0].madanhgia,
    MaGhiDanh,
    DiemGiangVien: Number(rows[0].diemgiangvien),
    DiemChatLuong: Number(rows[0].diemchatluong),
    GopY: rows[0].gopy,
    NgayGui: rows[0].ngaygui,
  };
}

// ======================== UC33: NỘP ĐƠN THÔI HỌC ========================
async function listStudentDropoutRequests(maHocVien) {
  const { rows: regRows } = await db.query(
    `SELECT dk.MaDangKy, lt.TenLoTrinh, dk.TrangThaiHocTap
     FROM dang_ky_lo_trinh dk
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaHocVien = $1
     ORDER BY dk.NgayDangKy DESC`,
    [maHocVien]
  );

  const { rows: donRows } = await db.query(
    `SELECT d.*, lt.TenLoTrinh
     FROM don_thoi_hoc d
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = d.MaDangKy
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaHocVien = $1
     ORDER BY d.NgayGui DESC`,
    [maHocVien]
  );

  return {
    DangKyHienTai: regRows.find((r) => r.trangthaihoctap === 'DANG_HOC') || null,
    DanhSachDon: donRows.map((d) => ({
      MaDon: d.madon,
      MaDangKy: d.madangky,
      TenLoTrinh: d.tenlotrinh,
      LyDo: d.lydo,
      NgayGui: d.ngaygui,
      NgayDuyet: d.ngayduyet,
      TrangThai: d.trangthai,
    })),
  };
}

async function submitDropoutRequest(maHocVien, { LyDo }) {
  if (!LyDo || !String(LyDo).trim()) {
    throw new AppError('Vui lòng nhập lý do xin thôi học', 400);
  }

  const { rows: activeRegs } = await db.query(
    `SELECT MaDangKy FROM dang_ky_lo_trinh WHERE MaHocVien = $1 AND TrangThaiHocTap = 'DANG_HOC' LIMIT 1`,
    [maHocVien]
  );
  if (!activeRegs[0]) {
    throw new AppError('Bạn hiện không có lộ trình nào đang theo học để nộp đơn thôi học', 400);
  }

  const maDangKy = activeRegs[0].madangky;
  const { rows: existing } = await db.query(
    `SELECT MaDon, TrangThai FROM don_thoi_hoc WHERE MaDangKy = $1`,
    [maDangKy]
  );
  if (existing.length > 0) {
    throw new AppError(
      `Bạn đã nộp đơn thôi học (${existing[0].madon}) với trạng thái ${existing[0].trangthai}`,
      409
    );
  }

  const maDon = generateId(PREFIXES.DON_THOI_HOC);
  const { rows } = await db.query(
    `INSERT INTO don_thoi_hoc (MaDon, MaDangKy, LyDo, TrangThai)
     VALUES ($1, $2, $3, 'CHO_DUYET')
     RETURNING *`,
    [maDon, maDangKy, LyDo.trim()]
  );

  return {
    MaDon: rows[0].madon,
    MaDangKy,
    LyDo: rows[0].lydo,
    NgayGui: rows[0].ngaygui,
    TrangThai: rows[0].trangthai,
  };
}

module.exports = {
  getStudentLearningOverview,
  listStudentEvaluations,
  submitEvaluation,
  listStudentDropoutRequests,
  submitDropoutRequest,
};
