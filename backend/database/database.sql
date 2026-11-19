ROLLBACK;

DROP SCHEMA IF EXISTS public CASCADE;

CREATE SCHEMA public;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. HÀM TRIGGER TỰ ĐỘNG SINH KHÓA CHÍNH (ID) DẠNG CHUỖI THÔNG MINH
-- ============================================================================

-- Hàm 1: Sinh ID dạng Tiền tố + Số thứ tự (VD: VT001, VT002...)
CREATE OR REPLACE FUNCTION fn_gen_simple_id()
RETURNS TRIGGER AS $$
DECLARE
    prefix TEXT := TG_ARGV[0];
    pad_len INT := TG_ARGV[1]::INT;
    next_seq INT;
BEGIN
    IF NEW.id IS NULL OR trim(NEW.id) = '' THEN
        EXECUTE format(
            'SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM %s) AS INT)), 0) + 1 FROM %I.%I WHERE id LIKE $1',
            LENGTH(prefix) + 1, TG_TABLE_SCHEMA, TG_TABLE_NAME
        ) INTO next_seq USING prefix || '%';

        NEW.id := prefix || LPAD(next_seq::TEXT, pad_len, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Hàm 2: Sinh ID dạng Tiền tố + Năm/Tháng + Số thứ tự (VD: KH2026-001, LH202611-001)
CREATE OR REPLACE FUNCTION fn_gen_time_id()
RETURNS TRIGGER AS $$
DECLARE
    prefix TEXT := TG_ARGV[0];
    date_format TEXT := TG_ARGV[1];
    pad_len INT := TG_ARGV[2]::INT;
    time_part TEXT;
    pattern TEXT;
    next_seq INT;
BEGIN
    IF NEW.id IS NULL OR trim(NEW.id) = '' THEN
        time_part := TO_CHAR(CURRENT_DATE, date_format);
        pattern := prefix || time_part || '-%';

        EXECUTE format(
            'SELECT COALESCE(MAX(CAST(SPLIT_PART(id, ''-'', 2) AS INT)), 0) + 1 FROM %I.%I WHERE id LIKE $1',
            TG_TABLE_SCHEMA, TG_TABLE_NAME
        ) INTO next_seq USING pattern;

        NEW.id := prefix || time_part || '-' || LPAD(next_seq::TEXT, pad_len, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 2. TẠO CẤU TRÚC 26 BẢNG (KHÓA CHÍNH CHUỖI CHO CÁC BẢNG QUAN TRỌNG)
-- ============================================================================

-- Vai trò: ID chuỗi (VT001, VT002...)
CREATE TABLE vai_tro (
    id VARCHAR(20) PRIMARY KEY,
    ten_vai_tro VARCHAR(50) NOT NULL UNIQUE,
    mo_ta TEXT
);

-- Tài khoản & Người dùng: ID số (SERIAL)
CREATE TABLE tai_khoan (
    id SERIAL PRIMARY KEY,
    vai_tro_id VARCHAR(20) NOT NULL REFERENCES vai_tro (id) ON DELETE RESTRICT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động'
);

CREATE TABLE nguoi_dung (
    id SERIAL PRIMARY KEY,
    tai_khoan_id INT UNIQUE REFERENCES tai_khoan (id) ON DELETE SET NULL,
    ho_ten VARCHAR(150) NOT NULL,
    ngay_sinh DATE,
    so_dien_thoai VARCHAR(20),
    email VARCHAR(150) UNIQUE
);

-- Học viên: ID chuỗi tự sinh (HV202611-001)
CREATE TABLE hoc_vien (
    id VARCHAR(30) PRIMARY KEY,
    nguoi_dung_id INT NOT NULL UNIQUE REFERENCES nguoi_dung (id) ON DELETE CASCADE,
    nguoi_giam_ho VARCHAR(150),
    sdt_giam_ho VARCHAR(20),
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động'
);

-- Nhân viên: ID chuỗi tự sinh (NV202611-001)
CREATE TABLE nhan_vien (
    id VARCHAR(30) PRIMARY KEY,
    nguoi_dung_id INT NOT NULL UNIQUE REFERENCES nguoi_dung (id) ON DELETE CASCADE,
    ngay_vao_lam DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang làm việc',
    luong_co_ban NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (luong_co_ban >= 0),
    he_so_luong NUMERIC(5, 2) NOT NULL DEFAULT 1.0 CHECK (he_so_luong >= 0),
    bang_cap VARCHAR(255)
);

-- Lộ trình: ID chuỗi tự sinh (LT2026-001)
CREATE TABLE lo_trinh (
    id VARCHAR(30) PRIMARY KEY,
    ten_lo_trinh VARCHAR(150) NOT NULL,
    mo_ta TEXT,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động'
);

-- Khóa học: ID chuỗi tự sinh (KH2026-001)
CREATE TABLE khoa_hoc (
    id VARCHAR(30) PRIMARY KEY,
    lo_trinh_id VARCHAR(30) NOT NULL REFERENCES lo_trinh (id) ON DELETE CASCADE,
    ten_khoa_hoc VARCHAR(150) NOT NULL,
    thu_tu INT NOT NULL DEFAULT 1,
    so_buoi INT NOT NULL DEFAULT 1 CHECK (so_buoi > 0),
    so_buoi_tuan INT NOT NULL DEFAULT 3 CHECK (so_buoi_tuan BETWEEN 1 AND 7),
    hoc_phi_mac_dinh NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hoc_phi_mac_dinh >= 0),
    diem_dau_vao_tu NUMERIC(4, 2) DEFAULT 0 CHECK (diem_dau_vao_tu >= 0),
    diem_dau_vao_den NUMERIC(4, 2) CHECK (
        diem_dau_vao_den >= diem_dau_vao_tu
    ),
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động',
    CONSTRAINT uq_khoa_hoc_lo_trinh_thu_tu UNIQUE (lo_trinh_id, thu_tu)
);

-- Phòng học: ID chuỗi tự sinh (PH001)
CREATE TABLE phong_hoc (
    id VARCHAR(20) PRIMARY KEY,
    ten_phong VARCHAR(100) NOT NULL UNIQUE,
    suc_chua INT NOT NULL CHECK (suc_chua > 0),
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động'
);

-- Lớp học: ID chuỗi tự sinh (LH202611-001)
CREATE TABLE lop_hoc (
    id VARCHAR(30) PRIMARY KEY,
    khoa_hoc_id VARCHAR(30) NOT NULL REFERENCES khoa_hoc (id) ON DELETE RESTRICT,
    phong_hoc_id VARCHAR(20) REFERENCES phong_hoc (id) ON DELETE SET NULL,
    giang_vien_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ten_lop VARCHAR(150) NOT NULL,
    lich_hoc_tuan VARCHAR(50) DEFAULT '2,4,6',
    ca_hoc_mac_dinh VARCHAR(50) DEFAULT 'Ca Tối 1 (18:00 - 19:30)',
    si_so_toi_thieu INT NOT NULL DEFAULT 1 CHECK (si_so_toi_thieu > 0),
    si_so_toi_da INT NOT NULL CHECK (
        si_so_toi_da >= si_so_toi_thieu
    ),
    ngay_bat_dau DATE NOT NULL,
    ngay_ket_thuc DATE NOT NULL,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Chờ mở lớp',
    duong_dan_lop VARCHAR(255),
    CHECK (ngay_ket_thuc >= ngay_bat_dau)
);

-- Buổi học: ID số (SERIAL)
CREATE TABLE buoi_hoc (
    id SERIAL PRIMARY KEY,
    lop_hoc_id VARCHAR(30) NOT NULL REFERENCES lop_hoc (id) ON DELETE CASCADE,
    giang_vien_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    buoi_goc_id INT REFERENCES buoi_hoc (id) ON DELETE SET NULL,
    ngay_hoc DATE NOT NULL,
    ca_hoc VARCHAR(50) NOT NULL,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Chưa diễn ra',
    ly_do_nghi TEXT
);

-- Kiểm tra đầu vào: ID số (SERIAL)
CREATE TABLE kiem_tra_dau_vao (
    id SERIAL PRIMARY KEY,
    hoc_vien_id VARCHAR(30) NOT NULL REFERENCES hoc_vien (id) ON DELETE CASCADE,
    nguoi_nhap_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_kiem_tra DATE NOT NULL DEFAULT CURRENT_DATE,
    diem_nghe NUMERIC(4, 2) CHECK (diem_nghe >= 0),
    diem_noi NUMERIC(4, 2) CHECK (diem_noi >= 0),
    diem_doc NUMERIC(4, 2) CHECK (diem_doc >= 0),
    diem_viet NUMERIC(4, 2) CHECK (diem_viet >= 0)
);

-- Đăng ký lộ trình: ID chuỗi tự sinh (DK202611-001)
CREATE TABLE dang_ky_lo_trinh (
    id VARCHAR(30) PRIMARY KEY,
    hoc_vien_id VARCHAR(30) NOT NULL REFERENCES hoc_vien (id) ON DELETE RESTRICT,
    khoa_bat_dau_id VARCHAR(30) NOT NULL REFERENCES khoa_hoc (id) ON DELETE RESTRICT,
    kiem_tra_dau_vao_id INT REFERENCES kiem_tra_dau_vao (id) ON DELETE SET NULL,
    ly_do_chon_khac TEXT,
    tong_hoc_phi NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (tong_hoc_phi >= 0),
    nguoi_xac_nhan_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_xac_nhan_dong_du DATE,
    diem_tong_the NUMERIC(4, 2),
    ngay_kiem_tra_tong_the DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang học'
);

-- Ghi danh: ID chuỗi tự sinh (GD202611-001)
CREATE TABLE ghi_danh (
    id VARCHAR(30) PRIMARY KEY,
    dang_ky_lo_trinh_id VARCHAR(30) NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE CASCADE,
    lop_hoc_id VARCHAR(30) NOT NULL REFERENCES lop_hoc (id) ON DELETE RESTRICT,
    ngay_ghi_danh DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang học',
    UNIQUE (
        dang_ky_lo_trinh_id,
        lop_hoc_id
    )
);

-- Điểm danh, Kết quả, Đánh giá: ID số (SERIAL)
CREATE TABLE diem_danh (
    id SERIAL PRIMARY KEY,
    buoi_hoc_id INT NOT NULL REFERENCES buoi_hoc (id) ON DELETE CASCADE,
    ghi_danh_id VARCHAR(30) NOT NULL REFERENCES ghi_danh (id) ON DELETE CASCADE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Có mặt',
    ghi_chu TEXT,
    UNIQUE (buoi_hoc_id, ghi_danh_id)
);

CREATE TABLE ket_qua_hoc_tap (
    id SERIAL PRIMARY KEY,
    ghi_danh_id VARCHAR(30) NOT NULL UNIQUE REFERENCES ghi_danh (id) ON DELETE CASCADE,
    diem_nghe NUMERIC(4, 2) CHECK (diem_nghe >= 0),
    diem_noi NUMERIC(4, 2) CHECK (diem_noi >= 0),
    diem_doc NUMERIC(4, 2) CHECK (diem_doc >= 0),
    diem_viet NUMERIC(4, 2) CHECK (diem_viet >= 0),
    uoc_luong_ket_qua_thi NUMERIC(4, 2),
    nhan_xet TEXT,
    ngay_nhap DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE danh_gia (
    id SERIAL PRIMARY KEY,
    ghi_danh_id VARCHAR(30) NOT NULL UNIQUE REFERENCES ghi_danh (id) ON DELETE CASCADE,
    diem_giang_vien INT NOT NULL CHECK (
        diem_giang_vien BETWEEN 1 AND 5
    ),
    diem_khoa_hoc INT NOT NULL CHECK (diem_khoa_hoc BETWEEN 1 AND 5),
    diem_co_so_vat_chat INT NOT NULL CHECK (
        diem_co_so_vat_chat BETWEEN 1 AND 5
    ),
    diem_tiep_thu INT NOT NULL CHECK (diem_tiep_thu BETWEEN 1 AND 5),
    y_kien_khac TEXT,
    ngay_gui TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Đơn xin nghỉ học: ID số (SERIAL)
CREATE TABLE don_xin_nghi_hoc (
    id SERIAL PRIMARY KEY,
    dang_ky_lo_trinh_id VARCHAR(30) NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE CASCADE,
    nguoi_duyet_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ly_do TEXT NOT NULL,
    ngay_nop DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    ngay_duyet DATE,
    so_buoi_chua_hoc INT NOT NULL DEFAULT 0 CHECK (so_buoi_chua_hoc >= 0),
    so_tien_hoan NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (so_tien_hoan >= 0)
);

-- Giao dịch học phí (Biên lai): ID chuỗi tự sinh (BL202611-0001)
CREATE TABLE giao_dich_hoc_phi (
    id VARCHAR(30) PRIMARY KEY,
    dang_ky_lo_trinh_id VARCHAR(30) NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE RESTRICT,
    nhan_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE RESTRICT,
    giao_dich_goc_id VARCHAR(30) REFERENCES giao_dich_hoc_phi (id) ON DELETE SET NULL,
    loai_giao_dich VARCHAR(50) NOT NULL,
    so_tien NUMERIC(15, 2) NOT NULL CHECK (so_tien > 0),
    ngay_giao_dich TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ghi_chu TEXT
);

-- Chấm công, Đơn nghỉ phép, Đơn thôi việc, Lương: ID số (SERIAL)
CREATE TABLE cham_cong (
    id SERIAL PRIMARY KEY,
    nhan_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    ngay_cham_cong DATE NOT NULL DEFAULT CURRENT_DATE,
    gio_vao TIME,
    gio_ra TIME,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Có mặt',
    UNIQUE (nhan_vien_id, ngay_cham_cong)
);

CREATE TABLE don_nghi_phep (
    id SERIAL PRIMARY KEY,
    nhan_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    nguoi_duyet_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    tu_ngay DATE NOT NULL,
    den_ngay DATE NOT NULL,
    ly_do TEXT NOT NULL,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    CHECK (den_ngay >= tu_ngay)
);

CREATE TABLE don_thoi_viec (
    id SERIAL PRIMARY KEY,
    nhan_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    nguoi_duyet_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_nop DATE NOT NULL DEFAULT CURRENT_DATE,
    ngay_hieu_luc DATE NOT NULL,
    ly_do TEXT NOT NULL,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    CHECK (ngay_hieu_luc >= ngay_nop)
);

CREATE TABLE luong (
    id SERIAL PRIMARY KEY,
    nhan_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE RESTRICT,
    nguoi_duyet_id VARCHAR(30) REFERENCES nhan_vien (id) ON DELETE SET NULL,
    loai_giao_dich VARCHAR(50) NOT NULL,
    thang_nam VARCHAR(7) NOT NULL,
    so_gio_can_cu NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (so_gio_can_cu >= 0),
    so_cong_can_cu NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (so_cong_can_cu >= 0),
    don_gia NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
    so_tien NUMERIC(15, 2) NOT NULL,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt'
);

CREATE TABLE cau_hinh_he_thong (
    khoa VARCHAR(100) PRIMARY KEY,
    gia_tri TEXT NOT NULL,
    mo_ta TEXT
);

CREATE TABLE phan_nhom_giang_vien (
    id SERIAL PRIMARY KEY,
    lan_chay INT NOT NULL DEFAULT 1,
    giang_vien_id VARCHAR(30) NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    chi_so_1 NUMERIC(10, 4),
    chi_so_2 NUMERIC(10, 4),
    chi_so_3 NUMERIC(10, 4),
    nhom INT,
    nhan_nhom VARCHAR(100)
);

CREATE TABLE nhat_ky_thao_tac (
    id SERIAL PRIMARY KEY,
    tai_khoan_id INT REFERENCES tai_khoan (id) ON DELETE SET NULL,
    hanh_dong VARCHAR(50) NOT NULL,
    bang_tac_dong VARCHAR(100) NOT NULL,
    ban_ghi_id VARCHAR(50),
    ly_do TEXT,
    thoi_gian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE thong_bao (
    id SERIAL PRIMARY KEY,
    nguoi_gui_id INT REFERENCES tai_khoan (id) ON DELETE SET NULL,
    doi_tuong_nhan VARCHAR(50) NOT NULL DEFAULT 'Tất cả',
    tieu_de VARCHAR(200) NOT NULL,
    noi_dung TEXT NOT NULL,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. GẮN TRIGGER SINH KHÓA CHÍNH CHUỖI TỰ ĐỘNG CHO CÁC BẢNG QUAN TRỌNG
-- ============================================================================

CREATE TRIGGER trg_id_vai_tro BEFORE INSERT ON vai_tro
FOR EACH ROW EXECUTE FUNCTION fn_gen_simple_id('VT', '3');

CREATE TRIGGER trg_id_phong_hoc BEFORE INSERT ON phong_hoc
FOR EACH ROW EXECUTE FUNCTION fn_gen_simple_id('PH', '3');

CREATE TRIGGER trg_id_lo_trinh BEFORE INSERT ON lo_trinh
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('LT', 'YYYY', '3');

CREATE TRIGGER trg_id_khoa_hoc BEFORE INSERT ON khoa_hoc
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('KH', 'YYYY', '3');

CREATE TRIGGER trg_id_hoc_vien BEFORE INSERT ON hoc_vien
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('HV', 'YYYYMM', '3');

CREATE TRIGGER trg_id_nhan_vien BEFORE INSERT ON nhan_vien
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('NV', 'YYYYMM', '3');

CREATE TRIGGER trg_id_lop_hoc BEFORE INSERT ON lop_hoc
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('LH', 'YYYYMM', '3');

CREATE TRIGGER trg_id_dang_ky BEFORE INSERT ON dang_ky_lo_trinh
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('DK', 'YYYYMM', '3');

CREATE TRIGGER trg_id_ghi_danh BEFORE INSERT ON ghi_danh
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('GD', 'YYYYMM', '3');

CREATE TRIGGER trg_id_bien_lai BEFORE INSERT ON giao_dich_hoc_phi
FOR EACH ROW EXECUTE FUNCTION fn_gen_time_id('BL', 'YYYYMM', '4');

-- ============================================================================
-- 4. NẠP DỮ LIỆU MẪU TỐI GIẢN: 6 TÀI KHOẢN CƠ BẢN (MẬT KHẨU: 123456)
-- ============================================================================

-- Trigger tự sinh VT001..VT006
INSERT INTO
    vai_tro (ten_vai_tro, mo_ta)
VALUES (
        'Admin',
        'Quản trị viên toàn hệ thống'
    ),
    (
        'DaoTao',
        'Nhân viên phòng Đào tạo'
    ),
    (
        'KeToan',
        'Nhân viên phòng Kế toán'
    ),
    (
        'NhanSu',
        'Nhân viên phòng Nhân sự'
    ),
    (
        'GiangVien',
        'Giảng viên giảng dạy tại trung tâm'
    ),
    (
        'HocVien',
        'Học viên theo học tại trung tâm'
    );

INSERT INTO
    tai_khoan (
        vai_tro_id,
        username,
        password_hash
    )
VALUES (
        'VT001',
        'admin',
        crypt ('123456', gen_salt ('bf', 10))
    ),
    (
        'VT002',
        'daotao',
        crypt ('123456', gen_salt ('bf', 10))
    ),
    (
        'VT003',
        'ketoan',
        crypt ('123456', gen_salt ('bf', 10))
    ),
    (
        'VT004',
        'nhansu',
        crypt ('123456', gen_salt ('bf', 10))
    ),
    (
        'VT005',
        'giangvien',
        crypt ('123456', gen_salt ('bf', 10))
    ),
    (
        'VT006',
        'hocvien',
        crypt ('123456', gen_salt ('bf', 10))
    );

INSERT INTO
    nguoi_dung (
        tai_khoan_id,
        ho_ten,
        ngay_sinh,
        so_dien_thoai,
        email
    )
VALUES (
        1,
        'Quản Trị Viên',
        '1990-01-01',
        '0901000001',
        'admin@center.edu.vn'
    ),
    (
        2,
        'Nhân Viên Đào Tạo',
        '1995-05-10',
        '0901000002',
        'daotao@center.edu.vn'
    ),
    (
        3,
        'Nhân Viên Kế Toán',
        '1994-08-15',
        '0901000003',
        'ketoan@center.edu.vn'
    ),
    (
        4,
        'Nhân Viên Nhân Sự',
        '1996-03-20',
        '0901000004',
        'nhansu@center.edu.vn'
    ),
    (
        5,
        'Giảng Viên Mẫu',
        '1992-07-12',
        '0901000005',
        'giangvien@center.edu.vn'
    ),
    (
        6,
        'Học Viên Mẫu',
        '2004-09-25',
        '0901000006',
        'hocvien@center.edu.vn'
    );

-- Trigger tự sinh NV202611-001..NV202611-005 và HV202611-001
INSERT INTO
    nhan_vien (
        nguoi_dung_id,
        luong_co_ban,
        he_so_luong,
        bang_cap
    )
VALUES (
        1,
        15000000,
        1.5,
        'Thạc sĩ Quản trị Hệ thống'
    ),
    (
        2,
        9000000,
        1.2,
        'Cử nhân Quản lý Giáo dục'
    ),
    (
        3,
        9500000,
        1.2,
        'Cử nhân Kế toán'
    ),
    (
        4,
        8500000,
        1.1,
        'Cử nhân Nhân sự'
    ),
    (
        5,
        12000000,
        1.4,
        'Thạc sĩ Ngôn ngữ Anh - IELTS 8.5'
    );

INSERT INTO hoc_vien (nguoi_dung_id) VALUES (6);

INSERT INTO
    cau_hinh_he_thong (khoa, gia_tri, mo_ta)
VALUES (
        'TEN_TRUNG_TAM',
        'Trung tâm Anh ngữ Quốc tế Cần Thơ',
        'Tên hiển thị trên phiếu thu và báo cáo'
    ),
    (
        'DON_GIA_GIO_DAY_MAC_DINH',
        '250000',
        'Đơn giá mặc định mỗi giờ giảng dạy (VNĐ)'
    ),
    (
        'DIEM_DAT_KHOA_HOC',
        '5.0',
        'Điểm trung bình tối thiểu để đạt khóa học'
    );
SELECT * from giao_dich_hoc_phi;
SELECT * from tai_khoan;
