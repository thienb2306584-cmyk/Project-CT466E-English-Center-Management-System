-- ============================================================================
-- SEED DỮ LIỆU MẪU HỆ THỐNG QUẢN LÝ TRUNG TÂM TIẾNG ANH
-- Mật khẩu chung cho toàn bộ tài khoản mẫu bên dưới: 123456
-- ============================================================================

-- Kích hoạt pgcrypto để băm mật khẩu chuẩn bcrypt ($2a$...) tương thích 100% với thư viện bcrypt của Node.js
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. TÀI KHOẢN MẪU CHO ĐỦ 6 VAI TRÒ (Mật khẩu đều là: 123456)
INSERT INTO
    tai_khoan (
        vai_tro_id,
        username,
        password_hash,
        trang_thai
    )
VALUES 
-- (
--         -- (
--         --     SELECT id
--         --     FROM vai_tro
--         --     WHERE
--         --         ten_vai_tro = 'Admin'
--         -- ),
--         -- 'admin',
--         -- crypt ('123456', gen_salt ('bf', 10)),
--         -- 'Hoạt động'
--     ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'DaoTao'
        ),
        'daotao01',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'KeToan'
        ),
        'ketoan01',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'NhanSu'
        ),
        'nhansu01',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'GiangVien'
        ),
        'gv_minh',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'GiangVien'
        ),
        'gv_lan',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'HocVien'
        ),
        'hv001',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'HocVien'
        ),
        'hv002',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM vai_tro
            WHERE
                ten_vai_tro = 'HocVien'
        ),
        'hv003',
        crypt ('123456', gen_salt ('bf', 10)),
        'Hoạt động'
    )
ON CONFLICT (username) DO NOTHING;

-- 2. NGƯỜI DÙNG (NHÂN VIÊN + GIẢNG VIÊN + HỌC VIÊN)
INSERT INTO
    nguoi_dung (
        tai_khoan_id,
        ho_ten,
        ngay_sinh,
        so_dien_thoai,
        email
    )
VALUES 
-- (
--         (
--             SELECT id
--             FROM tai_khoan
--             WHERE
--                 username = 'admin'
--         ),
--         'Nguyễn Quản Trị',
--         '1990-01-15',
--         '0901000001',
--         'admin@center.edu.vn'
--     ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'daotao01'
        ),
        'Trần Thị Đào Tạo',
        '1995-04-20',
        '0901000002',
        'daotao01@center.edu.vn'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'ketoan01'
        ),
        'Lê Văn Kế Toán',
        '1993-08-12',
        '0901000003',
        'ketoan01@center.edu.vn'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'nhansu01'
        ),
        'Phạm Thị Nhân Sự',
        '1994-11-05',
        '0901000004',
        'nhansu01@center.edu.vn'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'gv_minh'
        ),
        'ThS. Hoàng Nhật Minh',
        '1991-06-18',
        '0901000005',
        'minh.gv@center.edu.vn'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'gv_lan'
        ),
        'Cô Đặng Ngọc Lan',
        '1996-09-25',
        '0901000006',
        'lan.gv@center.edu.vn'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'hv001'
        ),
        'Võ Minh Khang',
        '2004-03-10',
        '0912000001',
        'khang.hv@gmail.com'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'hv002'
        ),
        'Nguyễn Thị Thanh Trúc',
        '2005-07-22',
        '0912000002',
        'truc.hv@gmail.com'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'hv003'
        ),
        'Trần Quốc Bảo',
        '2003-12-01',
        '0912000003',
        'bao.hv@gmail.com'
    ),
    (
        NULL,
        'Lý Hoàng Yến',
        '2006-02-14',
        '0912000004',
        'yen.hv@gmail.com'
    )
ON CONFLICT (email) DO NOTHING;

-- 3. HỒ SƠ NHÂN VIÊN & GIẢNG VIÊN
INSERT INTO
    nhan_vien (
        nguoi_dung_id,
        ma_nhan_vien,
        ngay_vao_lam,
        trang_thai,
        luong_co_ban,
        he_so_luong,
        bang_cap
    )
VALUES 
-- (
--         (
--             SELECT id
--             FROM nguoi_dung
--             WHERE
--                 email = 'admin@center.edu.vn'
--         ),
--         'NV001',
--         '2024-01-01',
--         'Đang làm việc',
--         15000000,
--         1.5,
--         'Thạc sĩ Quản trị Hệ thống'
--     ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'daotao01@center.edu.vn'
        ),
        'NV002',
        '2024-03-01',
        'Đang làm việc',
        9000000,
        1.2,
        'Cử nhân Quản lý Giáo dục'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'ketoan01@center.edu.vn'
        ),
        'NV003',
        '2024-03-15',
        'Đang làm việc',
        9500000,
        1.2,
        'Cử nhân Kế toán - Kiểm toán'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'nhansu01@center.edu.vn'
        ),
        'NV004',
        '2024-04-01',
        'Đang làm việc',
        8500000,
        1.1,
        'Cử nhân Quản trị Nhân lực'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'minh.gv@center.edu.vn'
        ),
        'GV001',
        '2024-02-01',
        'Đang làm việc',
        12000000,
        1.4,
        'Thạc sĩ Ngôn ngữ Anh - IELTS 8.5'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'lan.gv@center.edu.vn'
        ),
        'GV002',
        '2024-05-01',
        'Đang làm việc',
        10000000,
        1.3,
        'Cử nhân Sư phạm Anh - IELTS 8.0'
    )
ON CONFLICT (ma_nhan_vien) DO NOTHING;

-- 4. HỒ SƠ HỌC VIÊN
INSERT INTO
    hoc_vien (
        nguoi_dung_id,
        ma_hoc_vien,
        nguoi_giam_ho,
        sdt_giam_ho,
        trang_thai
    )
VALUES 
-- (
--         (
--             SELECT id
--             FROM nguoi_dung
--             WHERE
--                 email = 'khang.hv@gmail.com'
--         ),
--         'HV2026001',
--         'Võ Văn Hùng',
--         '0988111222',
--         'Hoạt động'
--     ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'truc.hv@gmail.com'
        ),
        'HV2026002',
        'Nguyễn Văn Nam',
        '0988333444',
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'bao.hv@gmail.com'
        ),
        'HV2026003',
        NULL,
        NULL,
        'Hoạt động'
    ),
    (
        (
            SELECT id
            FROM nguoi_dung
            WHERE
                email = 'yen.hv@gmail.com'
        ),
        'HV2026004',
        'Lý Thị Mai',
        '0988555666',
        'Hoạt động'
    )
ON CONFLICT (ma_hoc_vien) DO NOTHING;

-- 5. PHÒNG HỌC
INSERT INTO
    phong_hoc (
        ten_phong,
        suc_chua,
        trang_thai
    )
VALUES (
        'Phòng A101 - Tầng 1',
        25,
        'Hoạt động'
    ),
    (
        'Phòng A102 - Tầng 1',
        20,
        'Hoạt động'
    ),
    (
        'Phòng B201 - Tầng 2 (Lab)',
        18,
        'Hoạt động'
    ),
    (
        'Phòng B202 - Tầng 2',
        30,
        'Hoạt động'
    )
ON CONFLICT (ten_phong) DO NOTHING;

-- 6. LỘ TRÌNH & KHÓA HỌC
INSERT INTO
    lo_trinh (
        id,
        ten_lo_trinh,
        mo_ta,
        trang_thai
    )
VALUES (
        3,
        'Lộ trình IELTS Chuyên Sâu (0 - 6.5+)',
        'Lộ trình 3 giai đoạn từ mất gốc đến đạt mục tiêu IELTS 6.5+',
        'Hoạt động'
    ),
    (
        4,
        'Lộ trình Tiếng Anh Giao Tiếp Quốc Tế',
        'Phát triển toàn diện phản xạ nghe nói trong môi trường công sở',
        'Hoạt động'
    )
ON CONFLICT (id) DO NOTHING;
SELECT * from lo_trinh;
SELECT setval(
        'lo_trinh_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM lo_trinh
            ), 1
        )
    );

INSERT INTO
    khoa_hoc (
        id,
        lo_trinh_id,
        ten_khoa_hoc,
        thu_tu,
        so_buoi,
        hoc_phi_mac_dinh,
        diem_dau_vao_tu,
        diem_dau_vao_den,
        trang_thai
    )
VALUES (
        1,
        1,
        'IELTS Foundation (Nền tảng)',
        1,
        24,
        4500000,
        0.0,
        3.5,
        'Hoạt động'
    ),
    (
        2,
        1,
        'IELTS Intermediate (Trung cấp)',
        2,
        24,
        5500000,
        3.6,
        5.0,
        'Hoạt động'
    ),
    (
        3,
        1,
        'IELTS Intensive (Luyện đề)',
        3,
        24,
        6500000,
        5.1,
        9.0,
        'Hoạt động'
    ),
    (
        4,
        2,
        'Communication Elementary',
        1,
        20,
        3500000,
        0.0,
        4.5,
        'Hoạt động'
    ),
    (
        5,
        2,
        'Communication Upper-Inter',
        2,
        20,
        4200000,
        4.6,
        9.0,
        'Hoạt động'
    )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
        'khoa_hoc_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM khoa_hoc
            ), 1
        )
    );

-- 7. LỚP HỌC & LỊCH BUỔI HỌC
INSERT INTO
    lop_hoc (
        id,
        khoa_hoc_id,
        phong_hoc_id,
        giang_vien_id,
        ten_lop,
        si_so_toi_thieu,
        si_so_toi_da,
        ngay_bat_dau,
        ngay_ket_thuc,
        trang_thai
    )
VALUES (
        1,
        1,
        (
            SELECT id
            FROM phong_hoc
            WHERE
                ten_phong = 'Phòng A101 - Tầng 1'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        'IELTS-F01-K12',
        5,
        20,
        '2026-11-02',
        '2027-01-25',
        'Đang học'
    ),
    (
        2,
        2,
        (
            SELECT id
            FROM phong_hoc
            WHERE
                ten_phong = 'Phòng A102 - Tầng 1'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        'IELTS-I02-K12',
        5,
        18,
        '2026-11-03',
        '2027-01-26',
        'Đang học'
    ),
    (
        3,
        4,
        (
            SELECT id
            FROM phong_hoc
            WHERE
                ten_phong = 'Phòng B201 - Tầng 2 (Lab)'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        'COMM-E01-K08',
        5,
        15,
        '2026-12-01',
        '2027-02-15',
        'Chờ mở lớp'
    )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
        'lop_hoc_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM lop_hoc
            ), 1
        )
    );

INSERT INTO
    buoi_hoc (
        id,
        lop_hoc_id,
        giang_vien_id,
        ngay_hoc,
        ca_hoc,
        trang_thai
    )
VALUES (
        1,
        1,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        '2026-11-16',
        'Ca Tối 1 (18:00 - 19:30)',
        'Đã diễn ra'
    ),
    (
        2,
        1,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        '2026-11-18',
        'Ca Tối 1 (18:00 - 19:30)',
        'Đã diễn ra'
    ),
    (
        3,
        1,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        '2026-11-20',
        'Ca Tối 1 (18:00 - 19:30)',
        'Chưa diễn ra'
    ),
    (
        4,
        2,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        '2026-11-17',
        'Ca Tối 2 (19:45 - 21:15)',
        'Đã diễn ra'
    ),
    (
        5,
        2,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        '2026-11-19',
        'Ca Tối 2 (19:45 - 21:15)',
        'Chưa diễn ra'
    )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
        'buoi_hoc_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM buoi_hoc
            ), 1
        )
    );

-- 8. KIỂM TRA ĐẦU VÀO & ĐĂNG KÝ LỘ TRÌNH & GIAO DỊCH HỌC PHÍ
INSERT INTO
    kiem_tra_dau_vao (
        id,
        hoc_vien_id,
        nguoi_nhap_id,
        ngay_kiem_tra,
        diem_nghe,
        diem_noi,
        diem_doc,
        diem_viet
    )
VALUES (
        1,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026001'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-10-25',
        3.0,
        3.0,
        3.5,
        2.5
    ),
    (
        2,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026002'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-10-26',
        4.5,
        4.0,
        4.5,
        4.0
    ),
    (
        3,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026003'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-10-28',
        3.5,
        3.0,
        3.0,
        3.0
    ),
    (
        4,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026004'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-11-10',
        2.5,
        2.5,
        3.0,
        2.0
    )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
        'kiem_tra_dau_vao_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM kiem_tra_dau_vao
            ), 1
        )
    );

-- HV001, HV002, HV003 đã đóng đủ học phí (ngay_xac_nhan_dong_du != NULL -> đủ điều kiện xếp lớp)
-- HV004 mới đăng ký, chưa đóng học phí -> dùng để test luồng Thu học phí
INSERT INTO
    dang_ky_lo_trinh (
        id,
        hoc_vien_id,
        khoa_bat_dau_id,
        kiem_tra_dau_vao_id,
        tong_hoc_phi,
        nguoi_xac_nhan_id,
        ngay_xac_nhan_dong_du,
        trang_thai
    )
VALUES (
        1,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026001'
        ),
        1,
        1,
        16500000,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        '2026-10-27',
        'Đang học'
    ),
    (
        2,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026002'
        ),
        2,
        2,
        12000000,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        '2026-10-28',
        'Đang học'
    ),
    (
        3,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026003'
        ),
        1,
        3,
        16500000,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        '2026-10-30',
        'Đang học'
    ),
    (
        4,
        (
            SELECT id
            FROM hoc_vien
            WHERE
                ma_hoc_vien = 'HV2026004'
        ),
        1,
        4,
        16500000,
        NULL,
        NULL,
        'Đang học'
    )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
        'dang_ky_lo_trinh_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM dang_ky_lo_trinh
            ), 1
        )
    );

INSERT INTO
    giao_dich_hoc_phi (
        dang_ky_lo_trinh_id,
        nhan_vien_id,
        loai_giao_dich,
        so_tien,
        so_bien_lai,
        ghi_chu
    )
VALUES (
        1,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        'Thu học phí',
        16500000,
        'BL-2026-0001',
        'Thu trọn gói lộ trình IELTS 0 - 6.5+'
    ),
    (
        2,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        'Thu học phí',
        12000000,
        'BL-2026-0002',
        'Thu trọn gói từ IELTS Intermediate'
    ),
    (
        3,
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        'Thu học phí',
        16500000,
        'BL-2026-0003',
        'Thu chuyển khoản học phí lộ trình'
    )
ON CONFLICT (so_bien_lai) DO NOTHING;

-- 9. GHI DANH VÀO LỚP, ĐIỂM DANH & KẾT QUẢ HỌC TẬP
INSERT INTO
    ghi_danh (
        id,
        dang_ky_lo_trinh_id,
        lop_hoc_id,
        ngay_ghi_danh,
        trang_thai
    )
VALUES (
        1,
        1,
        1,
        '2026-10-29',
        'Đang học'
    ),
    (
        2,
        3,
        1,
        '2026-10-30',
        'Đang học'
    ),
    (
        3,
        2,
        2,
        '2026-10-30',
        'Đang học'
    )
ON CONFLICT (
    dang_ky_lo_trinh_id,
    lop_hoc_id
) DO NOTHING;

SELECT setval(
        'ghi_danh_id_seq', COALESCE(
            (
                SELECT MAX(id)
                FROM ghi_danh
            ), 1
        )
    );

INSERT INTO
    diem_danh (
        buoi_hoc_id,
        ghi_danh_id,
        trang_thai,
        ghi_chu
    )
VALUES (1, 1, 'Có mặt', NULL),
    (
        1,
        2,
        'Đi trễ',
        'Trễ 10 phút do kẹt xe'
    ),
    (2, 1, 'Có mặt', NULL),
    (2, 2, 'Có mặt', NULL),
    (4, 3, 'Có mặt', NULL)
ON CONFLICT (buoi_hoc_id, ghi_danh_id) DO NOTHING;

INSERT INTO
    ket_qua_hoc_tap (
        ghi_danh_id,
        diem_nghe,
        diem_noi,
        diem_doc,
        diem_viet,
        uoc_luong_ket_qua_thi,
        nhan_xet
    )
VALUES (
        1,
        4.5,
        4.0,
        4.5,
        4.0,
        4.5,
        'Tiến bộ đều cả 4 kỹ năng, đủ điều kiện lên lớp Intermediate'
    ),
    (
        3,
        5.5,
        5.0,
        5.5,
        5.0,
        5.5,
        'Nắm vững cấu trúc Writing Task 1 & 2'
    )
ON CONFLICT (ghi_danh_id) DO NOTHING;

-- 10. ĐÁNH GIÁ CUỐI KHÓA (Dữ liệu nền cho K-means phân nhóm giảng viên)
INSERT INTO
    danh_gia (
        ghi_danh_id,
        diem_giang_vien,
        diem_khoa_hoc,
        diem_co_so_vat_chat,
        diem_tiep_thu,
        y_kien_khac
    )
VALUES (
        1,
        5,
        5,
        4,
        5,
        'Thầy Minh giảng bài cực kỳ dễ hiểu và nhiệt tình sửa bài Writing'
    ),
    (
        2,
        5,
        4,
        4,
        4,
        'Giảng viên truyền đạt tốt, phòng học mát mẻ'
    ),
    (
        3,
        4,
        5,
        5,
        4,
        'Cô Lan phát âm chuẩn, luyện Speaking rất sát đề'
    )
ON CONFLICT (ghi_danh_id) DO NOTHING;

-- 11. CHẤM CÔNG & BẢNG LƯƠNG MẪU THÁNG 11/2026
INSERT INTO
    cham_cong (
        nhan_vien_id,
        ngay_cham_cong,
        gio_vao,
        gio_ra,
        trang_thai
    )
VALUES (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-11-17',
        '07:55:00',
        '17:05:00',
        'Có mặt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        '2026-11-18',
        '08:00:00',
        '17:00:00',
        'Có mặt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        '2026-11-17',
        '07:50:00',
        '17:00:00',
        'Có mặt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        '2026-11-16',
        '17:45:00',
        '19:40:00',
        'Có mặt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        '2026-11-17',
        '19:30:00',
        '21:20:00',
        'Có mặt'
    )
ON CONFLICT (nhan_vien_id, ngay_cham_cong) DO NOTHING;

INSERT INTO
    luong (
        nhan_vien_id,
        nguoi_duyet_id,
        loai_giao_dich,
        thang_nam,
        so_gio_can_cu,
        so_cong_can_cu,
        don_gia,
        so_tien,
        trang_thai_duyet
    )
VALUES (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV002'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        'Chi lương tháng',
        '2026-10',
        0,
        26,
        350000,
        9100000,
        'Đã duyệt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV001'
        ),
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'NV003'
        ),
        'Chi lương tháng',
        '2026-10',
        48,
        0,
        250000,
        12000000,
        'Đã duyệt'
    ),
    (
        (
            SELECT id
            FROM nhan_vien
            WHERE
                ma_nhan_vien = 'GV002'
        ),
        NULL,
        'Ứng lương',
        '2026-11',
        0,
        0,
        0,
        2000000,
        'Chờ duyệt'
    );

-- 12. CẤU HÌNH HỆ THỐNG & NHẬT KÝ THAO TÁC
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
    )
ON CONFLICT (khoa) DO NOTHING;

INSERT INTO
    nhat_ky_thao_tac (
        tai_khoan_id,
        hanh_dong,
        bang_tac_dong,
        ban_ghi_id,
        ly_do
    )
VALUES (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'admin'
        ),
        'KHỞI_TẠO',
        'he_thong',
        1,
        'Khởi tạo dữ liệu hệ thống ban đầu'
    ),
    (
        (
            SELECT id
            FROM tai_khoan
            WHERE
                username = 'ketoan01'
        ),
        'THU_TIỀN',
        'giao_dich_hoc_phi',
        1,
        'Xác nhận thu đủ học phí lộ trình cho HV2026001'
    );