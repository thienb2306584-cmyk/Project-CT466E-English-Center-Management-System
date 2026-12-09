-- ============================================================================
-- DỮ LIỆU MẪU HỆ THỐNG QUẢN LÝ TRUNG TÂM TIẾNG ANH (ECMS)
-- Mật khẩu mặc định cho tất cả tài khoản mẫu: 123456
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. VAI TRÒ (5 vai trò chuẩn)
INSERT INTO vai_tro (MaVaiTro, TenVaiTro, MoTa) VALUES
('DAO_TAO', 'Nhân viên Đào tạo', 'Quản lý lộ trình, khóa học, lớp học, học viên, xếp lớp và duyệt đơn thôi học'),
('KE_TOAN', 'Nhân viên Kế toán', 'Thu học phí, hoàn học phí, lập bút toán điều chỉnh và thống kê doanh thu'),
('NHAN_SU', 'Nhân viên Nhân sự', 'Quản lý hồ sơ nhân sự, cấp/khóa tài khoản, cấu hình hệ thống, nhật ký và phân nhóm K-means'),
('GIANG_VIEN', 'Giảng viên', 'Xem lịch giảng dạy, điểm danh buổi học và đánh giá kỹ năng cuối khóa'),
('HOC_VIEN', 'Học viên', 'Xem tiến độ lộ trình, lịch học, điểm danh, kết quả, học phí, đánh giá và nộp đơn thôi học')
ON CONFLICT (MaVaiTro) DO NOTHING;

-- 2. CẤU HÌNH HỆ THỐNG (3 tham số mặc định)
INSERT INTO cau_hinh_he_thong (MaCauHinh, GiaTri, MoTa) VALUES
('HAN_GIU_CHO_NGAY', '7', 'Số ngày hiệu lực giữ chỗ trước khi kiểm tra đầu vào'),
('SO_CUM_KMEANS', '3', 'Số cụm phân loại chất lượng giảng viên'),
('TY_LE_HOAN_PHI', '100', 'Phần trăm học phí hoàn trả trên mỗi buổi chưa học')
ON CONFLICT (MaCauHinh) DO NOTHING;

-- 3. TÀI KHOẢN MẪU (Mật khẩu: 123456)
INSERT INTO tai_khoan (MaTaiKhoan, MaVaiTro, TenDangNhap, MatKhau, TrangThai) VALUES
('TK_20261201_NS01', 'NHAN_SU', 'admin_ns', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_DT01', 'DAO_TAO', 'admin_dt', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_KT01', 'KE_TOAN', 'admin_kt', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV01', 'GIANG_VIEN', 'gv01', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV02', 'GIANG_VIEN', 'gv02', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV03', 'GIANG_VIEN', 'gv03', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_HV01', 'HOC_VIEN', 'hv01', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_HV02', 'HOC_VIEN', 'hv02', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG');

-- 4. HỒ SƠ NHÂN SỰ & GIẢNG VIÊN
INSERT INTO ho_so_nhan_su (MaNhanSu, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, ChuyenMon, TrinhDo, NgayVaoLam, TrangThai) VALUES
('NS_20261201_NS01', 'TK_20261201_NS01', 'Phạm Thị Minh Thư', '1993-04-12', 'NU', '0901000001', 'nhansu@ecms.edu.vn', 'Quản trị Nhân sự', 'Cử nhân Quản trị Nhân lực', '2024-01-10', 'DANG_LAM_VIEC'),
('NS_20261201_DT01', 'TK_20261201_DT01', 'Trần Quốc Bảo', '1992-08-20', 'NAM', '0901000002', 'daotao@ecms.edu.vn', 'Quản lý Đào tạo', 'Thạc sĩ Quản lý Giáo dục', '2024-01-15', 'DANG_LAM_VIEC'),
('NS_20261201_KT01', 'TK_20261201_KT01', 'Lê Thị Thu Hà', '1994-11-05', 'NU', '0901000003', 'ketoan@ecms.edu.vn', 'Kế toán Doanh nghiệp', 'Cử nhân Kế toán', '2024-02-01', 'DANG_LAM_VIEC'),
('NS_20261201_GV01', 'TK_20261201_GV01', 'ThS. Hoàng Nhật Minh', '1990-06-18', 'NAM', '0901000011', 'gv01@ecms.edu.vn', 'IELTS Academic', 'Thạc sĩ Ngôn ngữ Anh - IELTS 8.5', '2024-02-15', 'DANG_LAM_VIEC'),
('NS_20261201_GV02', 'TK_20261201_GV02', 'Cô Đặng Ngọc Lan', '1995-09-25', 'NU', '0901000012', 'gv02@ecms.edu.vn', 'TOEIC & Giao tiếp', 'Cử nhân Sư phạm Anh - TOEIC 960', '2024-03-10', 'DANG_LAM_VIEC'),
('NS_20261201_GV03', 'TK_20261201_GV03', 'Thầy Nguyễn Hữu Phước', '1994-03-14', 'NAM', '0901000013', 'gv03@ecms.edu.vn', 'IELTS Foundation', 'Cử nhân Ngôn ngữ Anh - IELTS 7.5', '2024-06-01', 'DANG_LAM_VIEC');

-- 5. LỘ TRÌNH & KHÓA HỌC MẪU
-- Lộ trình 1: IELTS 4 kỹ năng thang 9.0 (3 khóa)
-- Lộ trình 2: TOEIC 2 kỹ năng thang 990 (2 khóa)
INSERT INTO lo_trinh (MaLoTrinh, TenLoTrinh, MoTa, TrangThai) VALUES
('LT_IELTS', 'Lộ trình IELTS 4 Kỹ năng (0 - 7.0+)', 'Đào tạo toàn diện 4 kỹ năng Nghe - Nói - Đọc - Viết theo thang điểm IELTS 9.0.', 'DANG_MO'),
('LT_TOEIC', 'Lộ trình TOEIC 2 Kỹ năng (0 - 650+)', 'Tập trung 2 kỹ năng Nghe - Đọc theo chuẩn đề thi TOEIC Quốc tế thang 990.', 'DANG_MO');

INSERT INTO khoa_hoc (MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa, TrangThai) VALUES
('IELTS_FOUNDATION', 'LT_IELTS', 'IELTS Foundation (Nền tảng 3.5)', 1, 0.00, 12, 3, 4800000, 'Xây dựng nền tảng từ vựng, ngữ pháp và phát âm 4 kỹ năng cơ bản.', 'DANG_MO'),
('IELTS_INTER', 'LT_IELTS', 'IELTS Intermediate (Mục tiêu 5.5)', 2, 4.00, 12, 3, 6000000, 'Phát triển kỹ năng làm bài IELTS 4 kỹ năng mức độ trung cấp.', 'DANG_MO'),
('IELTS_INTENSIVE', 'LT_IELTS', 'IELTS Intensive (Luyện đề 7.0+)', 3, 5.50, 12, 3, 7200000, 'Luyện đề chuyên sâu 4 kỹ năng với chiến thuật tối ưu band điểm.', 'DANG_MO'),
('TOEIC_BASIC', 'LT_TOEIC', 'TOEIC Foundation (Mục tiêu 450+)', 1, 0.00, 10, 2, 3500000, 'Củng cố ngữ pháp và kỹ năng Nghe - Đọc TOEIC cơ bản.', 'DANG_MO'),
('TOEIC_650', 'LT_TOEIC', 'TOEIC Target 650+ (Nâng cao)', 2, 450.00, 10, 2, 4500000, 'Chiến thuật giải nhanh Part 1-7 bài thi TOEIC Listening & Reading.', 'DANG_MO');

-- 6. PHÒNG HỌC (3 phòng học)
INSERT INTO phong_hoc (MaPhong, TenPhong, SucChua, TrangThai) VALUES
('P101', 'Phòng A101 - Tầng 1', 20, 'SAN_SANG'),
('P102', 'Phòng A102 - Tầng 1', 18, 'SAN_SANG'),
('P201', 'Phòng B201 - Tầng 2 (Lab)', 25, 'SAN_SANG');

-- 7. LỚP HỌC MẪU
INSERT INTO lop_hoc (MaLop, MaKhoaHoc, MaPhong, MaGiangVien, TenLop, LichHocTuan, SiSoToiDa, NgayBatDau, NgayKetThuc, TrangThai) VALUES
('LOP_20261201_0001', 'IELTS_INTER', 'P101', 'NS_20261201_GV01', 'IELTS-Inter-K12', 'Thứ 2 - Thứ 4 - Thứ 6 (18:00 - 19:30)', 18, '2026-11-16', '2026-12-11', 'DANG_HOC'),
('LOP_20261201_0002', 'TOEIC_650', 'P102', 'NS_20261201_GV02', 'TOEIC-650-K08', 'Thứ 3 - Thứ 5 (19:30 - 21:00)', 16, '2026-11-17', '2026-12-17', 'DANG_HOC'),
('LOP_20261201_0003', 'IELTS_FOUNDATION', 'P201', 'NS_20261201_GV03', 'IELTS-Found-K15', 'Thứ 2 - Thứ 4 - Thứ 6 (19:45 - 21:15)', 20, '2026-11-16', '2026-12-11', 'DANG_HOC'),
('LOP_20261201_0004', 'IELTS_INTENSIVE', 'P101', 'NS_20261201_GV01', 'IELTS-Intensive-K05', 'Thứ 3 - Thứ 5 - Thứ 7 (18:00 - 19:30)', 18, '2026-12-15', '2027-01-09', 'SAP_MO');

-- 8. LỊCH HỌC CHI TIẾT (sinh sẵn cho 4 lớp)
-- Lớp 1: LOP_20261201_0001 (12 buổi, Thứ 2-4-6 từ 2026-11-16)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu) VALUES
('LH_20261201_1001', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 1, '2026-11-16', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1002', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 2, '2026-11-18', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1003', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 3, '2026-11-20', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1004', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 4, '2026-11-23', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1005', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 5, '2026-11-25', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1006', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 6, '2026-11-27', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1007', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 7, '2026-11-30', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1008', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 8, '2026-12-02', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1009', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 9, '2026-12-04', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1010', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 10, '2026-12-07', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1011', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 11, '2026-12-09', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_1012', 'LOP_20261201_0001', 'NS_20261201_GV01', 'P101', 12, '2026-12-11', '18:00', '19:30', 'BINH_THUONG', NULL);

-- Lớp 2: LOP_20261201_0002 (10 buổi, Thứ 3-5 từ 2026-11-17)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu) VALUES
('LH_20261201_2001', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 1, '2026-11-17', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2002', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 2, '2026-11-19', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2003', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 3, '2026-11-24', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2004', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 4, '2026-11-26', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2005', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 5, '2026-12-01', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2006', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 6, '2026-12-03', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2007', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 7, '2026-12-08', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2008', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 8, '2026-12-10', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2009', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 9, '2026-12-15', '19:30', '21:00', 'BINH_THUONG', NULL),
('LH_20261201_2010', 'LOP_20261201_0002', 'NS_20261201_GV02', 'P102', 10, '2026-12-17', '19:30', '21:00', 'BINH_THUONG', NULL);

-- Lớp 3: LOP_20261201_0003 (12 buổi, Thứ 2-4-6 từ 2026-11-16)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu) VALUES
('LH_20261201_3001', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 1, '2026-11-16', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3002', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 2, '2026-11-18', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3003', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 3, '2026-11-20', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3004', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 4, '2026-11-23', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3005', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 5, '2026-11-25', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3006', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 6, '2026-11-27', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3007', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 7, '2026-11-30', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3008', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 8, '2026-12-02', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3009', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 9, '2026-12-04', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3010', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 10, '2026-12-07', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3011', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 11, '2026-12-09', '19:45', '21:15', 'BINH_THUONG', NULL),
('LH_20261201_3012', 'LOP_20261201_0003', 'NS_20261201_GV03', 'P201', 12, '2026-12-11', '19:45', '21:15', 'BINH_THUONG', NULL);

-- Lớp 4: LOP_20261201_0004 (SAP_MO - 12 buổi từ 2026-12-15)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu) VALUES
('LH_20261201_4001', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 1, '2026-12-15', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4002', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 2, '2026-12-17', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4003', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 3, '2026-12-19', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4004', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 4, '2026-12-22', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4005', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 5, '2026-12-24', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4006', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 6, '2026-12-26', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4007', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 7, '2026-12-29', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4008', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 8, '2026-12-31', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4009', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 9, '2027-01-02', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4010', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 10, '2027-01-05', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4011', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 11, '2027-01-07', '18:00', '19:30', 'BINH_THUONG', NULL),
('LH_20261201_4012', 'LOP_20261201_0004', 'NS_20261201_GV01', 'P101', 12, '2027-01-09', '18:00', '19:30', 'BINH_THUONG', NULL);

-- 9. HỌC VIÊN MẪU (2 học viên có tài khoản + 3 học viên phục vụ kiểm thử các trạng thái)
INSERT INTO hoc_vien (MaHocVien, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi, TrangThai) VALUES
('HV_20261201_0001', 'TK_20261201_HV01', 'Võ Minh Khang', '2004-03-10', 'NAM', '0912000001', 'khang.hv@gmail.com', 'Ninh Kiều, Cần Thơ', 'HOAT_DONG'),
('HV_20261201_0002', 'TK_20261201_HV02', 'Nguyễn Thị Thanh Trúc', '2005-07-22', 'NU', '0912000002', 'truc.hv@gmail.com', 'Cái Răng, Cần Thơ', 'HOAT_DONG'),
('HV_20261201_0003', NULL, 'Lê Hoàng Nam', '2003-11-15', 'NAM', '0912000003', 'nam.hv@gmail.com', 'Bình Thủy, Cần Thơ', 'HOAT_DONG'),
('HV_20261201_0004', NULL, 'Phạm Ngọc Mai', '2004-05-08', 'NU', '0912000004', 'mai.hv@gmail.com', 'Ô Môn, Cần Thơ', 'HOAT_DONG'),
('HV_20261201_0005', NULL, 'Đỗ Văn Tuấn', '2002-09-19', 'NAM', '0912000005', 'tuan.hv@gmail.com', 'Ninh Kiều, Cần Thơ', 'HOAT_DONG');

-- 10. PHIẾU GIỮ CHỖ MẪU (1 còn hạn, 1 đã hết hạn, 1 đã tiếp nhận)
INSERT INTO dang_ky_giu_cho (MaGiuCho, MaKhoaHoc, HoTen, SoDienThoai, Email, NgayDangKy, HanKiemTra, TrangThai) VALUES
('GC_20261201_0001', 'IELTS_FOUNDATION', 'Bùi Gia Hân', '0939111222', 'han.bui@gmail.com', CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_DATE + INTERVAL '6 days', 'CHO_KIEM_TRA'),
('GC_20261201_0002', 'TOEIC_BASIC', 'Trương Minh Trí', '0939333444', 'tri.truong@gmail.com', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_DATE - INTERVAL '3 days', 'CHO_KIEM_TRA'),
('GC_20261201_0003', 'IELTS_INTER', 'Võ Minh Khang', '0912000001', 'khang.hv@gmail.com', '2026-11-01 09:00:00', '2026-11-08', 'DA_TIEP_NHAN');

-- 11. KIỂM TRA ĐẦU VÀO MẪU (cả 4 kỹ năng IELTS và 2 kỹ năng TOEIC)
INSERT INTO kiem_tra_dau_vao (MaKetQuaDauVao, MaHocVien, MaGiuCho, MaNhanSu, DiemNghe, DiemNoi, DiemDoc, DiemViet, NgayKiemTra) VALUES
('KTDV_20261201_0001', 'HV_20261201_0001', 'GC_20261201_0003', 'NS_20261201_DT01', 4.50, 4.00, 4.50, 4.00, '2026-11-05'),
('KTDV_20261201_0002', 'HV_20261201_0002', NULL, 'NS_20261201_DT01', 260.00, NULL, 240.00, NULL, '2026-11-06'),
('KTDV_20261201_0003', 'HV_20261201_0003', NULL, 'NS_20261201_DT01', 3.00, 3.00, 3.50, 2.50, '2026-11-07'),
('KTDV_20261201_0004', 'HV_20261201_0004', NULL, 'NS_20261201_DT01', 3.50, 3.50, 3.00, 3.00, '2026-11-08');

-- 12. ĐĂNG KÝ LỘ TRÌNH MẪU
INSERT INTO dang_ky_lo_trinh (MaDangKy, MaHocVien, MaKetQuaDauVao, MaLoTrinh, ThuTuKhoaBatDau, LyDoChonKhoa, TongHocPhi, TrangThaiHocPhi, KetQuaTongThe, TrangThaiHocTap, NgayDangKy) VALUES
('DK_20261201_0001', 'HV_20261201_0001', 'KTDV_20261201_0001', 'LT_IELTS', 2, NULL, 13200000, 'DA_DONG_DU', NULL, 'DANG_HOC', '2026-11-06'),
('DK_20261201_0002', 'HV_20261201_0002', 'KTDV_20261201_0002', 'LT_TOEIC', 2, NULL, 4500000, 'DA_DONG_DU', NULL, 'DANG_HOC', '2026-11-07'),
('DK_20261201_0003', 'HV_20261201_0003', 'KTDV_20261201_0003', 'LT_IELTS', 1, NULL, 18000000, 'DA_DONG_DU', NULL, 'DANG_HOC', '2026-11-08'),
('DK_20261201_0004', 'HV_20261201_0004', 'KTDV_20261201_0004', 'LT_IELTS', 1, NULL, 18000000, 'DA_DONG_DU', NULL, 'THOI_HOC', '2026-11-09'),
('DK_20261201_0005', 'HV_20261201_0005', NULL, 'LT_TOEIC', 1, NULL, 8000000, 'CHUA_DONG', NULL, 'CHO_THANH_TOAN', '2026-12-01');

-- 13. GIAO DỊCH TÀI CHÍNH MẪU
INSERT INTO giao_dich_tai_chinh (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo, NgayGiaoDich) VALUES
('TX_20261201_0001', 'DK_20261201_0001', 'NS_20261201_KT01', NULL, 'THU_HOC_PHI', 13200000, 'CHUYEN_KHOAN', 'BL_20261106_0001', 'Thu học phí trọn gói IELTS Intermediate + Intensive', '2026-11-06 10:15:00'),
('TX_20261201_0002', 'DK_20261201_0002', 'NS_20261201_KT01', NULL, 'THU_HOC_PHI', 4500000, 'TIEN_MAT', 'BL_20261107_0002', 'Thu học phí TOEIC Target 650+', '2026-11-07 14:30:00'),
('TX_20261201_0003', 'DK_20261201_0003', 'NS_20261201_KT01', NULL, 'THU_HOC_PHI', 18000000, 'CHUYEN_KHOAN', 'BL_20261108_0003', 'Thu học phí trọn lộ trình IELTS', '2026-11-08 09:00:00'),
('TX_20261201_0004', 'DK_20261201_0004', 'NS_20261201_KT01', NULL, 'THU_HOC_PHI', 18000000, 'TIEN_MAT', 'BL_20261109_0004', 'Thu học phí trọn lộ trình IELTS', '2026-11-09 15:20:00');

-- 14. GHI DANH MẪU (cho cả 3 giảng viên gv01, gv02, gv03 có dữ liệu điểm danh & đánh giá)
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai) VALUES
('GD_20261201_0001', 'DK_20261201_0001', 'LOP_20261201_0001', '2026-11-10', 'DANG_HOC'),
('GD_20261201_0002', 'DK_20261201_0002', 'LOP_20261201_0002', '2026-11-10', 'DANG_HOC'),
('GD_20261201_0003', 'DK_20261201_0003', 'LOP_20261201_0003', '2026-11-10', 'DANG_HOC'),
('GD_20261201_0004', 'DK_20261201_0004', 'LOP_20261201_0003', '2026-11-10', 'DA_THOI_HOC');

-- 15. ĐIỂM DANH MẪU
INSERT INTO diem_danh (MaLichHoc, MaGhiDanh, TrangThai, GhiChu) VALUES
-- GV01: Chuyên cần 100%
('LH_20261201_1001', 'GD_20261201_0001', 'CO_MAT', NULL),
('LH_20261201_1002', 'GD_20261201_0001', 'CO_MAT', NULL),
('LH_20261201_1003', 'GD_20261201_0001', 'CO_MAT', NULL),
('LH_20261201_1004', 'GD_20261201_0001', 'CO_MAT', NULL),
-- GV02: Chuyên cần 75%
('LH_20261201_2001', 'GD_20261201_0002', 'CO_MAT', NULL),
('LH_20261201_2002', 'GD_20261201_0002', 'CO_MAT', NULL),
('LH_20261201_2003', 'GD_20261201_0002', 'VANG_CO_PHEP', 'Xin nghỉ ốm'),
('LH_20261201_2004', 'GD_20261201_0002', 'DI_TRE', 'Đến trễ 10 phút'),
-- GV03: Chuyên cần 50% (1 học viên nghỉ, 1 học viên vắng)
('LH_20261201_3001', 'GD_20261201_0003', 'CO_MAT', NULL),
('LH_20261201_3002', 'GD_20261201_0003', 'VANG_KHONG_PHEP', NULL),
('LH_20261201_3003', 'GD_20261201_0003', 'CO_MAT', NULL),
('LH_20261201_3004', 'GD_20261201_0003', 'VANG_KHONG_PHEP', NULL),
('LH_20261201_3001', 'GD_20261201_0004', 'CO_MAT', NULL),
('LH_20261201_3002', 'GD_20261201_0004', 'VANG_KHONG_PHEP', NULL);

-- 16. KẾT QUẢ HỌC TẬP MẪU
INSERT INTO ket_qua_hoc_tap (MaGhiDanh, DiemNghe, DiemNoi, DiemDoc, DiemViet, NhanXet, KetQua, NgayDanhGia) VALUES
('GD_20261201_0001', 5.50, 5.00, 5.50, 5.00, 'Tiến bộ tốt, phản xạ nói tự tin.', 'CHUA_XET', '2026-12-01'),
('GD_20261201_0002', 320.00, NULL, 310.00, NULL, 'Cần luyện thêm tốc độ đọc Part 7.', 'CHUA_XET', '2026-12-01');

-- 17. PHIẾU ĐÁNH GIÁ MẪU (cho cả 3 giảng viên phục vụ K-means UC11)
INSERT INTO phieu_danh_gia (MaDanhGia, MaGhiDanh, DiemGiangVien, DiemChatLuong, GopY, NgayGui) VALUES
('DG_20261201_0001', 'GD_20261201_0001', 4.90, 4.80, 'Thầy giảng rất dễ hiểu và nhiệt tình.', '2026-12-02 10:00:00'),
('DG_20261201_0002', 'GD_20261201_0002', 3.90, 4.00, 'Cô dạy ổn, tài liệu bám sát đề thi.', '2026-12-02 11:00:00'),
('DG_20261201_0003', 'GD_20261201_0003', 2.60, 2.80, 'Cần giải thích chậm hơn phần ngữ pháp.', '2026-12-02 12:00:00');

-- 18. ĐƠN THÔI HỌC MẪU (đã duyệt, chưa hoàn học phí để test UC26)
INSERT INTO don_thoi_hoc (MaDon, MaDangKy, LyDo, NgayGui, MaNhanSuDuyet, NgayDuyet, TrangThai) VALUES
('DON_20261201_0001', 'DK_20261201_0004', 'Chuyển công tác sang tỉnh khác không thể tiếp tục học trực tiếp.', '2026-11-28', 'NS_20261201_DT01', '2026-11-29', 'DA_DUYET');
