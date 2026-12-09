const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { AppError } = require('../utils/response');

async function findAccountByUsername(tenDangNhap) {
  const { rows } = await db.query(
    `SELECT tk.MaTaiKhoan, tk.MaVaiTro, vt.TenVaiTro, tk.TenDangNhap, tk.MatKhau, tk.TrangThai,
            ns.MaNhanSu, ns.HoTen AS TenNhanSu,
            hv.MaHocVien, hv.HoTen AS TenHocVien
     FROM tai_khoan tk
     JOIN vai_tro vt ON vt.MaVaiTro = tk.MaVaiTro
     LEFT JOIN ho_so_nhan_su ns ON ns.MaTaiKhoan = tk.MaTaiKhoan
     LEFT JOIN hoc_vien hv ON hv.MaTaiKhoan = tk.MaTaiKhoan
     WHERE tk.TenDangNhap = $1 AND tk.TrangThai <> 'DA_XOA'`,
    [tenDangNhap]
  );
  return rows[0] || null;
}

async function getProfile(user) {
  const { rows } = await db.query(
    `SELECT tk.MaTaiKhoan, tk.TenDangNhap, tk.MaVaiTro, vt.TenVaiTro, tk.TrangThai AS TrangThaiTaiKhoan,
            ns.MaNhanSu, ns.HoTen AS ns_HoTen, ns.NgaySinh AS ns_NgaySinh, ns.GioiTinh AS ns_GioiTinh,
            ns.SoDienThoai AS ns_SDT, ns.Email AS ns_Email, ns.ChuyenMon, ns.TrinhDo, ns.NgayVaoLam,
            hv.MaHocVien, hv.HoTen AS hv_HoTen, hv.NgaySinh AS hv_NgaySinh, hv.GioiTinh AS hv_GioiTinh,
            hv.SoDienThoai AS hv_SDT, hv.Email AS hv_Email, hv.DiaChi
     FROM tai_khoan tk
     JOIN vai_tro vt ON vt.MaVaiTro = tk.MaVaiTro
     LEFT JOIN ho_so_nhan_su ns ON ns.MaTaiKhoan = tk.MaTaiKhoan
     LEFT JOIN hoc_vien hv ON hv.MaTaiKhoan = tk.MaTaiKhoan
     WHERE tk.MaTaiKhoan = $1`,
    [user.MaTaiKhoan]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy hồ sơ người dùng', 404);
  const r = rows[0];
  const isStudent = r.mavaitro === 'HOC_VIEN';
  return {
    MaTaiKhoan: r.mataikhoan,
    TenDangNhap: r.tendangnhap,
    MaVaiTro: r.mavaitro,
    TenVaiTro: r.tenvaitro,
    TrangThaiTaiKhoan: r.trangthaitaikhoan,
    MaNhanSu: r.manhansu,
    MaHocVien: r.mahocvien,
    HoTen: isStudent ? r.hv_hoten : r.ns_hoten,
    NgaySinh: isStudent ? r.hv_ngaysinh : r.ns_ngaysinh,
    GioiTinh: isStudent ? r.hv_gioitinh : r.ns_gioitinh,
    SoDienThoai: isStudent ? r.hv_sdt : r.ns_sdt,
    Email: isStudent ? r.hv_email : r.ns_email,
    ChuyenMon: r.chuyenmon,
    TrinhDo: r.trinhdo,
    NgayVaoLam: r.ngayvaolam,
    DiaChi: r.diachi,
  };
}

async function updateProfile(user, data) {
  const { SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi } = data;
  if (!SoDienThoai || !/^(0|\+84)[0-9]{8,10}$/.test(String(SoDienThoai).trim())) {
    throw new AppError('Số điện thoại không hợp lệ', 400);
  }
  if (Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(Email).trim())) {
    throw new AppError('Định dạng email không hợp lệ', 400);
  }
  if (GioiTinh && !['NAM', 'NU', 'KHAC'].includes(GioiTinh)) {
    throw new AppError('Giới tính phải là NAM, NU hoặc KHAC', 400);
  }

  if (user.MaVaiTro === 'HOC_VIEN') {
    if (Email) {
      const dup = await db.query(
        `SELECT 1 FROM hoc_vien WHERE LOWER(Email) = LOWER($1) AND MaHocVien <> $2 AND TrangThai <> 'DA_XOA'`,
        [Email.trim(), user.MaHocVien]
      );
      if (dup.rows.length > 0) {
        throw new AppError('Email đã được sử dụng bởi hồ sơ học viên khác', 409);
      }
    }
    await db.query(
      `UPDATE hoc_vien
       SET SoDienThoai = $1, Email = $2, NgaySinh = $3, GioiTinh = $4, DiaChi = $5, NgayCapNhat = CURRENT_TIMESTAMP
       WHERE MaHocVien = $6`,
      [SoDienThoai.trim(), Email ? Email.trim() : null, NgaySinh || null, GioiTinh || null, DiaChi || null, user.MaHocVien]
    );
  } else {
    if (!Email) throw new AppError('Email không được để trống đối với nhân sự', 400);
    const dup = await db.query(
      `SELECT 1 FROM ho_so_nhan_su WHERE LOWER(Email) = LOWER($1) AND MaNhanSu <> $2 AND TrangThai <> 'DA_XOA'`,
      [Email.trim(), user.MaNhanSu]
    );
    if (dup.rows.length > 0) {
      throw new AppError('Email đã được sử dụng bởi nhân sự khác', 409);
    }
    await db.query(
      `UPDATE ho_so_nhan_su
       SET SoDienThoai = $1, Email = $2, NgaySinh = $3, GioiTinh = $4, NgayCapNhat = CURRENT_TIMESTAMP
       WHERE MaNhanSu = $5`,
      [SoDienThoai.trim(), Email.trim(), NgaySinh || null, GioiTinh || null, user.MaNhanSu]
    );
  }

  return getProfile(user);
}

async function changePassword(maTaiKhoan, matKhauHienTai, matKhauMoi) {
  const { rows } = await db.query(
    `SELECT MatKhau FROM tai_khoan WHERE MaTaiKhoan = $1`,
    [maTaiKhoan]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy tài khoản', 404);

  const valid = await bcrypt.compare(matKhauHienTai, rows[0].matkhau);
  if (!valid) {
    throw new AppError('Mật khẩu hiện tại không chính xác', 400);
  }

  const hashed = await bcrypt.hash(matKhauMoi, 10);
  await db.query(
    `UPDATE tai_khoan SET MatKhau = $1, NgayCapNhat = CURRENT_TIMESTAMP WHERE MaTaiKhoan = $2`,
    [hashed, maTaiKhoan]
  );
}

async function getDashboardSummary(user) {
  const role = user.MaVaiTro;
  if (role === 'DAO_TAO') {
    const [students, classes, reservations, dropouts] = await Promise.all([
      db.query(`SELECT COUNT(*)::INT AS total FROM hoc_vien WHERE TrangThai <> 'DA_XOA'`),
      db.query(`SELECT COUNT(*)::INT AS total FROM lop_hoc WHERE TrangThai IN ('SAP_MO', 'DANG_HOC')`),
      db.query(`SELECT COUNT(*)::INT AS total FROM dang_ky_giu_cho WHERE TrangThai = 'CHO_KIEM_TRA' AND HanKiemTra >= CURRENT_DATE`),
      db.query(`SELECT COUNT(*)::INT AS total FROM don_thoi_hoc WHERE TrangThai = 'CHO_DUYET'`),
    ]);
    return {
      cards: [
        { label: 'Học viên hoạt động', value: students.rows[0].total, icon: 'school', color: 'primary' },
        { label: 'Lớp sắp mở & đang học', value: classes.rows[0].total, icon: 'class', color: 'success' },
        { label: 'Phiếu giữ chỗ chờ kiểm tra', value: reservations.rows[0].total, icon: 'event_available', color: 'info' },
        { label: 'Đơn thôi học chờ duyệt', value: dropouts.rows[0].total, icon: 'assignment_late', color: 'warning' },
      ],
    };
  }
  if (role === 'KE_TOAN') {
    const [pending, refund, rev] = await Promise.all([
      db.query(`SELECT COUNT(*)::INT AS total, COALESCE(SUM(TongHocPhi), 0)::BIGINT AS amount FROM dang_ky_lo_trinh WHERE TrangThaiHocPhi = 'CHUA_DONG'`),
      db.query(`SELECT COUNT(*)::INT AS total FROM don_thoi_hoc d JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = d.MaDangKy WHERE d.TrangThai = 'DA_DUYET' AND dk.TrangThaiHocPhi = 'DA_DONG_DU'`),
      db.query(`SELECT COALESCE(SUM(CASE WHEN LoaiGiaoDich = 'THU_HOC_PHI' THEN SoTien WHEN LoaiGiaoDich = 'HOAN_HOC_PHI' THEN -SoTien ELSE SoTien END), 0)::BIGINT AS net FROM giao_dich_tai_chinh`),
    ]);
    return {
      cards: [
        { label: 'Hồ sơ chờ thu học phí', value: pending.rows[0].total, icon: 'payments', color: 'warning' },
        { label: 'Tổng học phí chờ thu', value: Number(pending.rows[0].amount), isCurrency: true, icon: 'account_balance_wallet', color: 'info' },
        { label: 'Đơn chờ hoàn học phí', value: refund.rows[0].total, icon: 'currency_exchange', color: 'danger' },
        { label: 'Doanh thu thuần lũy kế', value: Number(rev.rows[0].net), isCurrency: true, icon: 'trending_up', color: 'success' },
      ],
    };
  }
  if (role === 'NHAN_SU') {
    const [staff, accounts, logs, evals] = await Promise.all([
      db.query(`SELECT COUNT(*)::INT AS total FROM ho_so_nhan_su WHERE TrangThai = 'DANG_LAM_VIEC'`),
      db.query(`SELECT COUNT(*)::INT AS total FROM tai_khoan WHERE TrangThai = 'HOAT_DONG'`),
      db.query(`SELECT COUNT(*)::INT AS total FROM nhat_ky_he_thong`),
      db.query(`SELECT COUNT(DISTINCT MaGiangVien)::INT AS total FROM phan_nhom_giang_vien`),
    ]);
    return {
      cards: [
        { label: 'Nhân sự đang làm việc', value: staff.rows[0].total, icon: 'badge', color: 'primary' },
        { label: 'Tài khoản hoạt động', value: accounts.rows[0].total, icon: 'manage_accounts', color: 'success' },
        { label: 'Giảng viên đã phân nhóm', value: evals.rows[0].total, icon: 'analytics', color: 'info' },
        { label: 'Bản ghi nhật ký hệ thống', value: logs.rows[0].total, icon: 'history', color: 'warning' },
      ],
    };
  }
  if (role === 'GIANG_VIEN') {
    const [classes, sessions, students] = await Promise.all([
      db.query(`SELECT COUNT(*)::INT AS total FROM lop_hoc WHERE MaGiangVien = $1 AND TrangThai IN ('SAP_MO', 'DANG_HOC')`, [user.MaNhanSu]),
      db.query(`SELECT COUNT(*)::INT AS total FROM lich_hoc lh JOIN lop_hoc l ON l.MaLop = lh.MaLop WHERE lh.MaGiangVienDay = $1 AND l.TrangThai IN ('SAP_MO', 'DANG_HOC') AND lh.LoaiBuoi <> 'BAO_NGHI'`, [user.MaNhanSu]),
      db.query(`SELECT COUNT(*)::INT AS total FROM ghi_danh gd JOIN lop_hoc l ON l.MaLop = gd.MaLop WHERE l.MaGiangVien = $1 AND gd.TrangThai = 'DANG_HOC'`, [user.MaNhanSu]),
    ]);
    return {
      cards: [
        { label: 'Lớp đang phụ trách', value: classes.rows[0].total, icon: 'class', color: 'primary' },
        { label: 'Tổng buổi giảng dạy', value: sessions.rows[0].total, icon: 'calendar_month', color: 'info' },
        { label: 'Học viên đang theo học', value: students.rows[0].total, icon: 'groups', color: 'success' },
      ],
    };
  }
  // HOC_VIEN
  const [enrolls, attendance, paid] = await Promise.all([
    db.query(`SELECT COUNT(*)::INT AS total FROM ghi_danh gd JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy WHERE dk.MaHocVien = $1`, [user.MaHocVien]),
    db.query(`SELECT COUNT(*) FILTER (WHERE dd.TrangThai IN ('CO_MAT', 'DI_TRE'))::INT AS present, COUNT(*)::INT AS total FROM diem_danh dd JOIN ghi_danh gd ON gd.MaGhiDanh = dd.MaGhiDanh JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = gd.MaDangKy WHERE dk.MaHocVien = $1`, [user.MaHocVien]),
    db.query(`SELECT COALESCE(SUM(CASE WHEN tx.LoaiGiaoDich = 'THU_HOC_PHI' THEN tx.SoTien ELSE 0 END), 0)::BIGINT AS total FROM giao_dich_tai_chinh tx JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = tx.MaDangKy WHERE dk.MaHocVien = $1`, [user.MaHocVien]),
  ]);
  const attRate = attendance.rows[0].total > 0
    ? Math.round((attendance.rows[0].present * 100) / attendance.rows[0].total)
    : 100;
  return {
    cards: [
      { label: 'Khóa học đã ghi danh', value: enrolls.rows[0].total, icon: 'menu_book', color: 'primary' },
      { label: 'Tỷ lệ chuyên cần', value: `${attRate}%`, icon: 'fact_check', color: 'success' },
      { label: 'Học phí đã đóng', value: Number(paid.rows[0].total), isCurrency: true, icon: 'receipt_long', color: 'info' },
    ],
  };
}

module.exports = {
  findAccountByUsername,
  getProfile,
  updateProfile,
  changePassword,
  getDashboardSummary,
};
