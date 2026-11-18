CREATE TABLE vai_tro (
    id SERIAL PRIMARY KEY,
    ten_vai_tro VARCHAR(50) NOT NULL UNIQUE,
    mo_ta TEXT
);

CREATE TABLE tai_khoan (
    id SERIAL PRIMARY KEY,
    vai_tro_id INT NOT NULL REFERENCES vai_tro (id) ON DELETE RESTRICT,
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

CREATE TABLE hoc_vien (
    id SERIAL PRIMARY KEY,
    nguoi_dung_id INT NOT NULL UNIQUE REFERENCES nguoi_dung (id) ON DELETE CASCADE,
    ma_hoc_vien VARCHAR(50) NOT NULL UNIQUE,
    nguoi_giam_ho VARCHAR(150),
    sdt_giam_ho VARCHAR(20)
);

CREATE TABLE nhan_vien (
    id SERIAL PRIMARY KEY,
    nguoi_dung_id INT NOT NULL UNIQUE REFERENCES nguoi_dung (id) ON DELETE CASCADE,
    ma_nhan_vien VARCHAR(50) NOT NULL UNIQUE,
    ngay_vao_lam DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang làm việc',
    luong_co_ban NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (luong_co_ban >= 0),
    he_so_luong NUMERIC(5, 2) NOT NULL DEFAULT 1.0 CHECK (he_so_luong >= 0),
    bang_cap VARCHAR(255)
);

CREATE TABLE lo_trinh (
    id SERIAL PRIMARY KEY,
    ten_lo_trinh VARCHAR(150) NOT NULL,
    mo_ta TEXT
);

CREATE TABLE khoa_hoc (
    id SERIAL PRIMARY KEY,
    lo_trinh_id INT NOT NULL REFERENCES lo_trinh (id) ON DELETE CASCADE,
    ten_khoa_hoc VARCHAR(150) NOT NULL,
    thu_tu INT NOT NULL DEFAULT 1,
    so_buoi INT NOT NULL DEFAULT 1 CHECK (so_buoi > 0),
    hoc_phi_mac_dinh NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hoc_phi_mac_dinh >= 0),
    diem_dau_vao_tu NUMERIC(4, 2) DEFAULT 0 CHECK (diem_dau_vao_tu >= 0),
    diem_dau_vao_den NUMERIC(4, 2) CHECK (
        diem_dau_vao_den >= diem_dau_vao_tu
    )
);

CREATE TABLE phong_hoc (
    id SERIAL PRIMARY KEY,
    ten_phong VARCHAR(100) NOT NULL UNIQUE,
    suc_chua INT NOT NULL CHECK (suc_chua > 0)
);

CREATE TABLE lop_hoc (
    id SERIAL PRIMARY KEY,
    khoa_hoc_id INT NOT NULL REFERENCES khoa_hoc (id) ON DELETE RESTRICT,
    phong_hoc_id INT REFERENCES phong_hoc (id) ON DELETE SET NULL,
    giang_vien_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ten_lop VARCHAR(150) NOT NULL,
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

CREATE TABLE buoi_hoc (
    id SERIAL PRIMARY KEY,
    lop_hoc_id INT NOT NULL REFERENCES lop_hoc (id) ON DELETE CASCADE,
    giang_vien_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    buoi_goc_id INT REFERENCES buoi_hoc (id) ON DELETE SET NULL,
    ngay_hoc DATE NOT NULL,
    ca_hoc VARCHAR(50) NOT NULL,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Chưa diễn ra',
    ly_do_nghi TEXT
);

CREATE TABLE kiem_tra_dau_vao (
    id SERIAL PRIMARY KEY,
    hoc_vien_id INT NOT NULL REFERENCES hoc_vien (id) ON DELETE CASCADE,
    nguoi_nhap_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_kiem_tra DATE NOT NULL DEFAULT CURRENT_DATE,
    diem_nghe NUMERIC(4, 2) CHECK (diem_nghe >= 0),
    diem_noi NUMERIC(4, 2) CHECK (diem_noi >= 0),
    diem_doc NUMERIC(4, 2) CHECK (diem_doc >= 0),
    diem_viet NUMERIC(4, 2) CHECK (diem_viet >= 0)
);

CREATE TABLE dang_ky_lo_trinh (
    id SERIAL PRIMARY KEY,
    hoc_vien_id INT NOT NULL REFERENCES hoc_vien (id) ON DELETE RESTRICT,
    khoa_bat_dau_id INT NOT NULL REFERENCES khoa_hoc (id) ON DELETE RESTRICT,
    kiem_tra_dau_vao_id INT REFERENCES kiem_tra_dau_vao (id) ON DELETE SET NULL,
    ly_do_chon_khac TEXT,
    tong_hoc_phi NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (tong_hoc_phi >= 0),
    nguoi_xac_nhan_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_xac_nhan_dong_du DATE,
    diem_tong_the NUMERIC(4, 2),
    ngay_kiem_tra_tong_the DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang học'
);

CREATE TABLE ghi_danh (
    id SERIAL PRIMARY KEY,
    dang_ky_lo_trinh_id INT NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE CASCADE,
    lop_hoc_id INT NOT NULL REFERENCES lop_hoc (id) ON DELETE RESTRICT,
    ngay_ghi_danh DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Đang học',
    UNIQUE (
        dang_ky_lo_trinh_id,
        lop_hoc_id
    )
);

CREATE TABLE diem_danh (
    id SERIAL PRIMARY KEY,
    buoi_hoc_id INT NOT NULL REFERENCES buoi_hoc (id) ON DELETE CASCADE,
    ghi_danh_id INT NOT NULL REFERENCES ghi_danh (id) ON DELETE CASCADE,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Có mặt',
    ghi_chu TEXT,
    UNIQUE (buoi_hoc_id, ghi_danh_id)
);

CREATE TABLE ket_qua_hoc_tap (
    id SERIAL PRIMARY KEY,
    ghi_danh_id INT NOT NULL UNIQUE REFERENCES ghi_danh (id) ON DELETE CASCADE,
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
    ghi_danh_id INT NOT NULL UNIQUE REFERENCES ghi_danh (id) ON DELETE CASCADE,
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

CREATE TABLE don_xin_nghi_hoc (
    id SERIAL PRIMARY KEY,
    dang_ky_lo_trinh_id INT NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE CASCADE,
    nguoi_duyet_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ly_do TEXT NOT NULL,
    ngay_nop DATE NOT NULL DEFAULT CURRENT_DATE,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    ngay_duyet DATE,
    so_buoi_chua_hoc INT NOT NULL DEFAULT 0 CHECK (so_buoi_chua_hoc >= 0),
    so_tien_hoan NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (so_tien_hoan >= 0)
);

CREATE TABLE giao_dich_hoc_phi (
    id SERIAL PRIMARY KEY,
    dang_ky_lo_trinh_id INT NOT NULL REFERENCES dang_ky_lo_trinh (id) ON DELETE RESTRICT,
    nhan_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE RESTRICT,
    giao_dich_goc_id INT REFERENCES giao_dich_hoc_phi (id) ON DELETE SET NULL,
    loai_giao_dich VARCHAR(50) NOT NULL,
    so_tien NUMERIC(15, 2) NOT NULL CHECK (so_tien > 0),
    so_bien_lai VARCHAR(50) UNIQUE,
    ngay_giao_dich TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ghi_chu TEXT
);

CREATE TABLE cham_cong (
    id SERIAL PRIMARY KEY,
    nhan_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    ngay_cham_cong DATE NOT NULL DEFAULT CURRENT_DATE,
    gio_vao TIME,
    gio_ra TIME,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'Có mặt',
    UNIQUE (nhan_vien_id, ngay_cham_cong)
);

CREATE TABLE don_nghi_phep (
    id SERIAL PRIMARY KEY,
    nhan_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    nguoi_duyet_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    tu_ngay DATE NOT NULL,
    den_ngay DATE NOT NULL,
    ly_do TEXT NOT NULL,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    CHECK (den_ngay >= tu_ngay)
);

CREATE TABLE don_thoi_viec (
    id SERIAL PRIMARY KEY,
    nhan_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
    nguoi_duyet_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
    ngay_nop DATE NOT NULL DEFAULT CURRENT_DATE,
    ngay_hieu_luc DATE NOT NULL,
    ly_do TEXT NOT NULL,
    trang_thai_duyet VARCHAR(30) NOT NULL DEFAULT 'Chờ duyệt',
    CHECK (ngay_hieu_luc >= ngay_nop)
);

CREATE TABLE luong (
    id SERIAL PRIMARY KEY,
    nhan_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE RESTRICT,
    nguoi_duyet_id INT REFERENCES nhan_vien (id) ON DELETE SET NULL,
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
    giang_vien_id INT NOT NULL REFERENCES nhan_vien (id) ON DELETE CASCADE,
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
    ban_ghi_id INT,
    ly_do TEXT,
    thoi_gian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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

    -- 1. Bổ sung cột trạng thái cho các bảng danh mục đào tạo
ALTER TABLE lo_trinh
ADD COLUMN trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động';

ALTER TABLE khoa_hoc
ADD COLUMN trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động';

ALTER TABLE phong_hoc
ADD COLUMN trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động';

-- 2. Bổ sung cột trạng thái cho hồ sơ học viên (phòng trường hợp cần khóa/ngừng theo dõi hồ sơ)
ALTER TABLE hoc_vien
ADD COLUMN trang_thai VARCHAR(30) NOT NULL DEFAULT 'Hoạt động';

select * from lop_hoc;

select * from khoa_hoc