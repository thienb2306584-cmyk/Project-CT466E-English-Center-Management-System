-- ============================================================================
-- HỆ THỐNG QUẢN LÝ TRUNG TÂM TIẾNG ANH (ECMS)
-- Lược đồ cơ sở dữ liệu PostgreSQL (21 bảng chuẩn BCNF)
-- ============================================================================

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. vai_tro: Danh mục vai trò người dùng
CREATE TABLE vai_tro (
    MaVaiTro VARCHAR(30) PRIMARY KEY,
    TenVaiTro VARCHAR(100) NOT NULL,
    MoTa TEXT
);

-- 2. tai_khoan: Tài khoản đăng nhập hệ thống
CREATE TABLE tai_khoan (
    MaTaiKhoan VARCHAR(30) PRIMARY KEY,
    MaVaiTro VARCHAR(30) NOT NULL REFERENCES vai_tro(MaVaiTro) ON DELETE RESTRICT,
    TenDangNhap VARCHAR(50) NOT NULL,
    MatKhau VARCHAR(255) NOT NULL,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'HOAT_DONG'
        CHECK (TrangThai IN ('HOAT_DONG', 'DA_KHOA', 'DA_XOA')),
    NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_tai_khoan_tendangnhap_active
    ON tai_khoan(TenDangNhap)
    WHERE TrangThai <> 'DA_XOA';

-- 3. ho_so_nhan_su: Hồ sơ nhân viên và giảng viên
CREATE TABLE ho_so_nhan_su (
    MaNhanSu VARCHAR(30) PRIMARY KEY,
    MaTaiKhoan VARCHAR(30) UNIQUE REFERENCES tai_khoan(MaTaiKhoan) ON DELETE SET NULL,
    HoTen VARCHAR(100) NOT NULL,
    NgaySinh DATE,
    GioiTinh VARCHAR(10) CHECK (GioiTinh IN ('NAM', 'NU', 'KHAC')),
    SoDienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    ChuyenMon VARCHAR(150),
    TrinhDo VARCHAR(100),
    NgayVaoLam DATE NOT NULL DEFAULT CURRENT_DATE,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'DANG_LAM_VIEC'
        CHECK (TrangThai IN ('DANG_LAM_VIEC', 'DA_NGHI_VIEC', 'DA_XOA')),
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. cau_hinh_he_thong: Tham số cấu hình vận hành động
CREATE TABLE cau_hinh_he_thong (
    MaCauHinh VARCHAR(50) PRIMARY KEY,
    GiaTri VARCHAR(255) NOT NULL,
    MoTa TEXT,
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. nhat_ky_he_thong: Nhật ký thao tác nhạy cảm
CREATE TABLE nhat_ky_he_thong (
    MaNhatKy SERIAL PRIMARY KEY,
    MaTaiKhoan VARCHAR(30) REFERENCES tai_khoan(MaTaiKhoan) ON DELETE SET NULL,
    HanhDong VARCHAR(50) NOT NULL,
    BangTacDong VARCHAR(50) NOT NULL,
    MaBanGhi VARCHAR(50) NOT NULL,
    LyDo TEXT NOT NULL,
    ThoiGian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. lo_trinh: Lộ trình đào tạo
CREATE TABLE lo_trinh (
    MaLoTrinh VARCHAR(30) PRIMARY KEY,
    TenLoTrinh VARCHAR(150) NOT NULL,
    MoTa TEXT,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'DANG_MO'
        CHECK (TrangThai IN ('DANG_MO', 'NGUNG_MO', 'DA_XOA')),
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. khoa_hoc: Khóa học thuộc lộ trình
CREATE TABLE khoa_hoc (
    MaKhoaHoc VARCHAR(30) PRIMARY KEY,
    MaLoTrinh VARCHAR(30) NOT NULL REFERENCES lo_trinh(MaLoTrinh) ON DELETE RESTRICT,
    TenKhoaHoc VARCHAR(150) NOT NULL,
    ThuTu INT NOT NULL CHECK (ThuTu >= 1),
    DiemDauVaoToiThieu DECIMAL(6,2) NOT NULL DEFAULT 0.00 CHECK (DiemDauVaoToiThieu >= 0),
    TongSoBuoi INT NOT NULL CHECK (TongSoBuoi > 0),
    SoBuoiTrongTuan INT NOT NULL DEFAULT 3 CHECK (SoBuoiTrongTuan BETWEEN 1 AND 7),
    HocPhi DECIMAL(12,0) NOT NULL DEFAULT 0 CHECK (HocPhi >= 0),
    MoTa TEXT,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'DANG_MO'
        CHECK (TrangThai IN ('DANG_MO', 'NGUNG_MO', 'DA_XOA')),
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_khoa_hoc_lotrinh_thutu UNIQUE (MaLoTrinh, ThuTu)
);

-- 8. dang_ky_giu_cho: Phiếu giữ chỗ trực tuyến cho khách vãng lai
CREATE TABLE dang_ky_giu_cho (
    MaGiuCho VARCHAR(30) PRIMARY KEY,
    MaKhoaHoc VARCHAR(30) NOT NULL REFERENCES khoa_hoc(MaKhoaHoc) ON DELETE RESTRICT,
    HoTen VARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(100),
    NgayDangKy TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    HanKiemTra DATE NOT NULL,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'CHO_KIEM_TRA'
        CHECK (TrangThai IN ('CHO_KIEM_TRA', 'DA_TIEP_NHAN', 'HET_HIEU_LUC', 'DA_XOA'))
);

-- 9. phong_hoc: Danh mục phòng học
CREATE TABLE phong_hoc (
    MaPhong VARCHAR(30) PRIMARY KEY,
    TenPhong VARCHAR(100) NOT NULL,
    SucChua INT NOT NULL CHECK (SucChua > 0),
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'SAN_SANG'
        CHECK (TrangThai IN ('SAN_SANG', 'BAO_TRI', 'DA_XOA'))
);

-- 10. lop_hoc: Thông tin lớp học
CREATE TABLE lop_hoc (
    MaLop VARCHAR(30) PRIMARY KEY,
    MaKhoaHoc VARCHAR(30) NOT NULL REFERENCES khoa_hoc(MaKhoaHoc) ON DELETE RESTRICT,
    MaPhong VARCHAR(30) NOT NULL REFERENCES phong_hoc(MaPhong) ON DELETE RESTRICT,
    MaGiangVien VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE RESTRICT,
    TenLop VARCHAR(150) NOT NULL,
    LichHocTuan VARCHAR(100) NOT NULL,
    SiSoToiDa INT NOT NULL CHECK (SiSoToiDa > 0),
    NgayBatDau DATE NOT NULL,
    NgayKetThuc DATE NOT NULL,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'SAP_MO'
        CHECK (TrangThai IN ('SAP_MO', 'DANG_HOC', 'DA_KET_THUC', 'DA_XOA')),
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (NgayKetThuc >= NgayBatDau)
);

-- 11. lich_hoc: Lịch chi tiết từng buổi học
CREATE TABLE lich_hoc (
    MaLichHoc VARCHAR(30) PRIMARY KEY,
    MaLop VARCHAR(30) NOT NULL REFERENCES lop_hoc(MaLop) ON DELETE CASCADE,
    MaGiangVienDay VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE RESTRICT,
    MaPhong VARCHAR(30) NOT NULL REFERENCES phong_hoc(MaPhong) ON DELETE RESTRICT,
    BuoiThu INT NOT NULL CHECK (BuoiThu >= 1),
    NgayHoc DATE NOT NULL,
    GioBatDau TIME NOT NULL,
    GioKetThuc TIME NOT NULL,
    LoaiBuoi VARCHAR(30) NOT NULL DEFAULT 'BINH_THUONG'
        CHECK (LoaiBuoi IN ('BINH_THUONG', 'BAO_NGHI', 'DAY_BU', 'DAY_THAY')),
    GhiChu TEXT,
    CONSTRAINT uq_lich_hoc_lop_buoi UNIQUE (MaLop, BuoiThu),
    CHECK (GioKetThuc > GioBatDau)
);

CREATE INDEX idx_lich_hoc_ngay ON lich_hoc(NgayHoc);
CREATE INDEX idx_lich_hoc_gv ON lich_hoc(MaGiangVienDay, NgayHoc);
CREATE INDEX idx_lich_hoc_phong ON lich_hoc(MaPhong, NgayHoc);

-- 12. hoc_vien: Hồ sơ học viên
CREATE TABLE hoc_vien (
    MaHocVien VARCHAR(30) PRIMARY KEY,
    MaTaiKhoan VARCHAR(30) UNIQUE REFERENCES tai_khoan(MaTaiKhoan) ON DELETE SET NULL,
    HoTen VARCHAR(100) NOT NULL,
    NgaySinh DATE,
    GioiTinh VARCHAR(10) CHECK (GioiTinh IN ('NAM', 'NU', 'KHAC')),
    SoDienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(100),
    DiaChi TEXT,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'HOAT_DONG'
        CHECK (TrangThai IN ('HOAT_DONG', 'NGUNG_HOC', 'DA_XOA')),
    NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 13. kiem_tra_dau_vao: Kết quả kiểm tra năng lực đầu vào (hỗ trợ 2 hoặc 4 kỹ năng)
CREATE TABLE kiem_tra_dau_vao (
    MaKetQuaDauVao VARCHAR(30) PRIMARY KEY,
    MaHocVien VARCHAR(30) NOT NULL REFERENCES hoc_vien(MaHocVien) ON DELETE CASCADE,
    MaGiuCho VARCHAR(30) UNIQUE REFERENCES dang_ky_giu_cho(MaGiuCho) ON DELETE SET NULL,
    MaNhanSu VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE RESTRICT,
    DiemNghe DECIMAL(6,2) CHECK (DiemNghe >= 0),
    DiemNoi DECIMAL(6,2) CHECK (DiemNoi >= 0),
    DiemDoc DECIMAL(6,2) CHECK (DiemDoc >= 0),
    DiemViet DECIMAL(6,2) CHECK (DiemViet >= 0),
    NgayKiemTra DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 14. dang_ky_lo_trinh: Hồ sơ đăng ký lộ trình học tập
CREATE TABLE dang_ky_lo_trinh (
    MaDangKy VARCHAR(30) PRIMARY KEY,
    MaHocVien VARCHAR(30) NOT NULL REFERENCES hoc_vien(MaHocVien) ON DELETE RESTRICT,
    MaKetQuaDauVao VARCHAR(30) UNIQUE REFERENCES kiem_tra_dau_vao(MaKetQuaDauVao) ON DELETE SET NULL,
    MaLoTrinh VARCHAR(30) NOT NULL REFERENCES lo_trinh(MaLoTrinh) ON DELETE RESTRICT,
    ThuTuKhoaBatDau INT NOT NULL,
    LyDoChonKhoa TEXT,
    TongHocPhi DECIMAL(12,0) NOT NULL DEFAULT 0 CHECK (TongHocPhi >= 0),
    TrangThaiHocPhi VARCHAR(30) NOT NULL DEFAULT 'CHUA_DONG'
        CHECK (TrangThaiHocPhi IN ('CHUA_DONG', 'DA_DONG_DU', 'DA_HOAN_HOC_PHI')),
    KetQuaTongThe DECIMAL(6,2),
    TrangThaiHocTap VARCHAR(30) NOT NULL DEFAULT 'CHO_THANH_TOAN'
        CHECK (TrangThaiHocTap IN ('CHO_THANH_TOAN', 'DANG_HOC', 'HOAN_THANH', 'THOI_HOC')),
    NgayDangKy DATE NOT NULL DEFAULT CURRENT_DATE,
    CONSTRAINT fk_dklt_khoahoc_batdau
        FOREIGN KEY (MaLoTrinh, ThuTuKhoaBatDau)
        REFERENCES khoa_hoc(MaLoTrinh, ThuTu) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX uq_dang_ky_active_hv
    ON dang_ky_lo_trinh(MaHocVien)
    WHERE TrangThaiHocTap IN ('CHO_THANH_TOAN', 'DANG_HOC');

-- 15. ghi_danh: Thông tin xếp lớp / ghi danh theo từng khóa trong lộ trình
CREATE TABLE ghi_danh (
    MaGhiDanh VARCHAR(30) PRIMARY KEY,
    MaDangKy VARCHAR(30) NOT NULL REFERENCES dang_ky_lo_trinh(MaDangKy) ON DELETE CASCADE,
    MaLop VARCHAR(30) NOT NULL REFERENCES lop_hoc(MaLop) ON DELETE RESTRICT,
    NgayGhiDanh DATE NOT NULL DEFAULT CURRENT_DATE,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'DANG_HOC'
        CHECK (TrangThai IN ('DANG_HOC', 'DA_HOAN_THANH', 'DA_THOI_HOC')),
    CONSTRAINT uq_ghi_danh_dk_lop UNIQUE (MaDangKy, MaLop)
);

-- 16. diem_danh: Điểm danh học viên theo từng buổi học
CREATE TABLE diem_danh (
    MaLichHoc VARCHAR(30) NOT NULL REFERENCES lich_hoc(MaLichHoc) ON DELETE CASCADE,
    MaGhiDanh VARCHAR(30) NOT NULL REFERENCES ghi_danh(MaGhiDanh) ON DELETE CASCADE,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'CO_MAT'
        CHECK (TrangThai IN ('CO_MAT', 'VANG_CO_PHEP', 'VANG_KHONG_PHEP', 'DI_TRE')),
    GhiChu TEXT,
    PRIMARY KEY (MaLichHoc, MaGhiDanh)
);

-- 17. ket_qua_hoc_tap: Điểm đánh giá kỹ năng và xếp loại cuối khóa
CREATE TABLE ket_qua_hoc_tap (
    MaGhiDanh VARCHAR(30) PRIMARY KEY REFERENCES ghi_danh(MaGhiDanh) ON DELETE CASCADE,
    DiemNghe DECIMAL(6,2) CHECK (DiemNghe >= 0),
    DiemNoi DECIMAL(6,2) CHECK (DiemNoi >= 0),
    DiemDoc DECIMAL(6,2) CHECK (DiemDoc >= 0),
    DiemViet DECIMAL(6,2) CHECK (DiemViet >= 0),
    NhanXet TEXT,
    KetQua VARCHAR(20) NOT NULL DEFAULT 'CHUA_XET'
        CHECK (KetQua IN ('CHUA_XET', 'DAT', 'CHUA_DAT')),
    NgayDanhGia DATE
);

-- 18. phieu_danh_gia: Phiếu đánh giá chất lượng giảng dạy cuối khóa của học viên
CREATE TABLE phieu_danh_gia (
    MaDanhGia VARCHAR(30) PRIMARY KEY,
    MaGhiDanh VARCHAR(30) NOT NULL UNIQUE REFERENCES ghi_danh(MaGhiDanh) ON DELETE CASCADE,
    DiemGiangVien DECIMAL(3,2) NOT NULL CHECK (DiemGiangVien BETWEEN 1.00 AND 5.00),
    DiemChatLuong DECIMAL(3,2) NOT NULL CHECK (DiemChatLuong BETWEEN 1.00 AND 5.00),
    GopY TEXT,
    NgayGui TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 19. don_thoi_hoc: Đơn xin thôi học giữa chừng
CREATE TABLE don_thoi_hoc (
    MaDon VARCHAR(30) PRIMARY KEY,
    MaDangKy VARCHAR(30) NOT NULL UNIQUE REFERENCES dang_ky_lo_trinh(MaDangKy) ON DELETE CASCADE,
    LyDo TEXT NOT NULL,
    NgayGui DATE NOT NULL DEFAULT CURRENT_DATE,
    MaNhanSuDuyet VARCHAR(30) REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE SET NULL,
    NgayDuyet DATE,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET'
        CHECK (TrangThai IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI'))
);

-- 20. giao_dich_tai_chinh: Sổ cái thu - hoàn - điều chỉnh bất biến
CREATE TABLE giao_dich_tai_chinh (
    MaGiaoDich VARCHAR(30) PRIMARY KEY,
    MaDangKy VARCHAR(30) NOT NULL REFERENCES dang_ky_lo_trinh(MaDangKy) ON DELETE RESTRICT,
    MaNhanVien VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE RESTRICT,
    MaGiaoDichGoc VARCHAR(30) REFERENCES giao_dich_tai_chinh(MaGiaoDich) ON DELETE RESTRICT,
    LoaiGiaoDich VARCHAR(30) NOT NULL DEFAULT 'THU_HOC_PHI'
        CHECK (LoaiGiaoDich IN ('THU_HOC_PHI', 'HOAN_HOC_PHI', 'DIEU_CHINH')),
    SoTien DECIMAL(12,0) NOT NULL CHECK (SoTien <> 0),
    HinhThuc VARCHAR(30) NOT NULL DEFAULT 'CHUYEN_KHOAN'
        CHECK (HinhThuc IN ('TIEN_MAT', 'CHUYEN_KHOAN')),
    SoBienLai VARCHAR(50) NOT NULL UNIQUE,
    LyDo TEXT,
    NgayGiaoDich TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 21. phan_nhom_giang_vien: Kết quả phân cụm K-means chất lượng giảng viên
CREATE TABLE phan_nhom_giang_vien (
    MaPhanNhom SERIAL PRIMARY KEY,
    MaGiangVien VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE CASCADE,
    MaNhanSuThucHien VARCHAR(30) NOT NULL REFERENCES ho_so_nhan_su(MaNhanSu) ON DELETE RESTRICT,
    NgayDanhGia DATE NOT NULL DEFAULT CURRENT_DATE,
    DiemDanhGiaTB DECIMAL(4,2) NOT NULL,
    TyLeChuyenCan DECIMAL(5,2) NOT NULL,
    TyLeHoanThanh DECIMAL(5,2) NOT NULL,
    KetQua VARCHAR(30) NOT NULL
        CHECK (KetQua IN ('HIEU_QUA_CAO', 'DAT_CHUAN', 'CAN_CAI_THIEN')),
    CONSTRAINT uq_phan_nhom_gv_ngay UNIQUE (MaGiangVien, NgayDanhGia)
);
