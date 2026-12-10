-- ============================================================================
-- 0. RESET TOÀN BỘ DỮ LIỆU 21 BẢNG VÀ ĐẶT LẠI SEQUENCE
-- ============================================================================
TRUNCATE TABLE
  phan_nhom_giang_vien,
  giao_dich_tai_chinh,
  don_thoi_hoc,
  phieu_danh_gia,
  ket_qua_hoc_tap,
  diem_danh,
  ghi_danh,
  dang_ky_lo_trinh,
  kiem_tra_dau_vao,
  hoc_vien,
  lich_hoc,
  lop_hoc,
  phong_hoc,
  dang_ky_giu_cho,
  khoa_hoc,
  lo_trinh,
  nhat_ky_he_thong,
  cau_hinh_he_thong,
  ho_so_nhan_su,
  tai_khoan,
  vai_tro
RESTART IDENTITY CASCADE;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. VAI TRÒ & CẤU HÌNH HỆ THỐNG
-- ============================================================================
INSERT INTO vai_tro (MaVaiTro, TenVaiTro, MoTa) VALUES
('DAO_TAO', 'Nhân viên Đào tạo', 'Quản lý lộ trình, khóa học, lớp học, học viên, xếp lớp và duyệt đơn thôi học'),
('KE_TOAN', 'Nhân viên Kế toán', 'Thu học phí, hoàn học phí, lập bút toán điều chỉnh và thống kê doanh thu'),
('NHAN_SU', 'Nhân viên Nhân sự', 'Quản lý hồ sơ nhân sự, cấp/khóa tài khoản, cấu hình hệ thống, nhật ký và phân nhóm K-means'),
('GIANG_VIEN', 'Giảng viên', 'Xem lịch giảng dạy, điểm danh buổi học và đánh giá kỹ năng cuối khóa'),
('HOC_VIEN', 'Học viên', 'Xem tiến độ lộ trình, lịch học, điểm danh, kết quả, học phí, đánh giá và nộp đơn thôi học');

INSERT INTO cau_hinh_he_thong (MaCauHinh, GiaTri, MoTa) VALUES
('HAN_GIU_CHO_NGAY', '7', 'Số ngày hiệu lực giữ chỗ trước khi kiểm tra đầu vào'),
('SO_CUM_KMEANS', '3', 'Số cụm phân loại chất lượng giảng viên'),
('TY_LE_HOAN_PHI', '100', 'Phần trăm học phí hoàn trả trên mỗi buổi chưa học');

-- ============================================================================
-- 2. TÀI KHOẢN & HỒ SƠ NHÂN SỰ (3 NHÂN VIÊN + 6 GIẢNG VIÊN)
-- ============================================================================
INSERT INTO tai_khoan (MaTaiKhoan, MaVaiTro, TenDangNhap, MatKhau, TrangThai) VALUES
('TK_20261201_NS01', 'NHAN_SU', 'admin_ns', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_DT01', 'DAO_TAO', 'admin_dt', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_KT01', 'KE_TOAN', 'admin_kt', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV01', 'GIANG_VIEN', 'gv01', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV02', 'GIANG_VIEN', 'gv02', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV03', 'GIANG_VIEN', 'gv03', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV04', 'GIANG_VIEN', 'gv04', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV05', 'GIANG_VIEN', 'gv05', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG'),
('TK_20261201_GV06', 'GIANG_VIEN', 'gv06', crypt('123456', gen_salt('bf', 10)), 'HOAT_DONG');

INSERT INTO ho_so_nhan_su (MaNhanSu, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, ChuyenMon, TrinhDo, NgayVaoLam, TrangThai) VALUES
('NS_20261201_NS01', 'TK_20261201_NS01', 'Phạm Thị Minh Thư', '1993-04-12', 'NU', '0901000001', 'nhansu@ecms.edu.vn', 'Quản trị Nhân sự', 'Cử nhân Quản trị Nhân lực', '2024-01-10', 'DANG_LAM_VIEC'),
('NS_20261201_DT01', 'TK_20261201_DT01', 'Trần Quốc Bảo', '1992-08-20', 'NAM', '0901000002', 'daotao@ecms.edu.vn', 'Quản lý Đào tạo', 'Thạc sĩ Quản lý Giáo dục', '2024-01-15', 'DANG_LAM_VIEC'),
('NS_20261201_KT01', 'TK_20261201_KT01', 'Lê Thị Thu Hà', '1994-11-05', 'NU', '0901000003', 'ketoan@ecms.edu.vn', 'Kế toán Doanh nghiệp', 'Cử nhân Kế toán', '2024-02-01', 'DANG_LAM_VIEC'),
('NS_20261201_GV01', 'TK_20261201_GV01', 'ThS. Hoàng Nhật Minh', '1990-06-18', 'NAM', '0901000011', 'gv01@ecms.edu.vn', 'IELTS Academic', 'Thạc sĩ Ngôn ngữ Anh - IELTS 8.5', '2024-02-15', 'DANG_LAM_VIEC'),
('NS_20261201_GV02', 'TK_20261201_GV02', 'Cô Vũ Thị Mai Anh', '1991-02-14', 'NU', '0901000012', 'gv02@ecms.edu.vn', 'IELTS Writing & Speaking', 'Thạc sĩ Giảng dạy Tiếng Anh - IELTS 8.0', '2024-03-01', 'DANG_LAM_VIEC'),
('NS_20261201_GV03', 'TK_20261201_GV03', 'Cô Đặng Ngọc Lan', '1995-09-25', 'NU', '0901000013', 'gv03@ecms.edu.vn', 'TOEIC Nghe & Đọc', 'Cử nhân Sư phạm Anh - TOEIC 960', '2024-03-10', 'DANG_LAM_VIEC'),
('NS_20261201_GV04', 'TK_20261201_GV04', 'Thầy Lâm Quốc Huy', '1996-10-08', 'NAM', '0901000014', 'gv04@ecms.edu.vn', 'TOEIC Cấp tốc', 'Cử nhân Ngôn ngữ Anh - TOEIC 910', '2024-04-15', 'DANG_LAM_VIEC'),
('NS_20261201_GV05', 'TK_20261201_GV05', 'ThS. Trần Minh Khôi', '1989-11-22', 'NAM', '0901000015', 'gv05@ecms.edu.vn', 'VSTEP B1 - B2', 'Thạc sĩ Ngôn ngữ Anh - VSTEP C1', '2024-05-01', 'DANG_LAM_VIEC'),
('NS_20261201_GV06', 'TK_20261201_GV06', 'Cô Nguyễn Thị Hồng Nhung', '1994-07-09', 'NU', '0901000016', 'gv06@ecms.edu.vn', 'VSTEP Nền tảng', 'Cử nhân Sư phạm Anh - VSTEP B2', '2024-06-01', 'DANG_LAM_VIEC');

-- ============================================================================
-- 3. 6 LỘ TRÌNH & 30 KHÓA HỌC
-- ============================================================================
INSERT INTO lo_trinh (MaLoTrinh, TenLoTrinh, MoTa, TrangThai) VALUES
('LT001', 'IELTS 0 – 5.5', 'Đầu ra mục tiêu: IELTS 5.5. Lộ trình 4 giai đoạn xây dựng nền tảng và kỹ năng làm bài IELTS 4 kỹ năng (thang 9.0).', 'DANG_MO'),
('LT002', 'IELTS 0 – 6.5', 'Đầu ra mục tiêu: IELTS 6.5. Lộ trình 6 giai đoạn chuyên sâu 4 kỹ năng hướng tới mục tiêu du học và miễn thi ngoại ngữ.', 'DANG_MO'),
('LT003', 'TOEIC 0 – 550', 'Đầu ra mục tiêu: TOEIC 550. Lộ trình 4 giai đoạn tập trung 2 kỹ năng Nghe - Đọc chuẩn đầu ra tốt nghiệp đại học.', 'DANG_MO'),
('LT004', 'TOEIC 0 – 750', 'Đầu ra mục tiêu: TOEIC 750. Lộ trình 6 giai đoạn nâng cao tốc độ xử lý đề thi TOEIC Listening & Reading (thang 990).', 'DANG_MO'),
('LT005', 'VSTEP 0 – B1', 'Đầu ra mục tiêu: VSTEP Bậc 3. Lộ trình 4 giai đoạn luyện thi khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam.', 'DANG_MO'),
('LT006', 'VSTEP 0 – B2', 'Đầu ra mục tiêu: VSTEP Bậc 4. Lộ trình 6 giai đoạn toàn diện 4 kỹ năng phục vụ thi cao học và chuẩn đầu ra chuyên ngành.', 'DANG_MO');

INSERT INTO khoa_hoc (MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa, TrangThai) VALUES
-- LT001: IELTS 0 – 5.5 (4 khóa)
('KH_LT001_01', 'LT001', 'IELTS Foundation', 1, 0.00, 12, 3, 4500000, 'Củng cố ngữ pháp cốt lõi, phát âm chuẩn IPA và từ vựng học thuật cơ bản.', 'DANG_MO'),
('KH_LT001_02', 'LT001', 'IELTS Basic', 2, 3.00, 12, 3, 5000000, 'Làm quen cấu trúc đề thi IELTS 4 kỹ năng và phương pháp xử lý các dạng câu hỏi cơ bản.', 'DANG_MO'),
('KH_LT001_03', 'LT001', 'IELTS Intermediate', 3, 4.00, 12, 3, 5500000, 'Phát triển kỹ năng viết Task 1, Task 2 và phản xạ Speaking Part 1-2.', 'DANG_MO'),
('KH_LT001_04', 'LT001', 'IELTS Exam Preparation', 4, 5.00, 12, 3, 6000000, 'Tổng ôn chiến thuật làm bài và giải đề thi thử chuẩn đầu ra IELTS 5.5.', 'DANG_MO'),

-- LT002: IELTS 0 – 6.5 (6 khóa)
('KH_LT002_01', 'LT002', 'IELTS Foundation', 1, 0.00, 12, 3, 4500000, 'Xây dựng nền tảng ngữ pháp, từ vựng và phát âm chuẩn cho người mới bắt đầu.', 'DANG_MO'),
('KH_LT002_02', 'LT002', 'IELTS Basic', 2, 3.00, 12, 3, 5000000, 'Rèn luyện kỹ năng nghe hiểu ý chính, đọc lướt và lập dàn ý cơ bản.', 'DANG_MO'),
('KH_LT002_03', 'LT002', 'IELTS Intermediate', 3, 4.00, 12, 3, 5500000, 'Nâng cao khả năng phân tích biểu đồ Writing Task 1 và mở rộng ý Speaking.', 'DANG_MO'),
('KH_LT002_04', 'LT002', 'IELTS Upper-Intermediate', 4, 5.00, 12, 3, 6200000, 'Thành thạo các dạng bài khó trong Reading/Listening và viết luận học thuật mạch lạc.', 'DANG_MO'),
('KH_LT002_05', 'LT002', 'IELTS Advanced', 5, 5.50, 12, 3, 6800000, 'Tối ưu từ vựng band cao, cấu trúc câu phức và xử lý Speaking Part 3 chuyên sâu.', 'DANG_MO'),
('KH_LT002_06', 'LT002', 'IELTS Exam Preparation', 6, 6.00, 12, 3, 7500000, 'Luyện đề cường độ cao dưới áp lực thời gian thực, cam kết mục tiêu IELTS 6.5.', 'DANG_MO'),

-- LT003: TOEIC 0 – 550 (4 khóa)
('KH_LT003_01', 'LT003', 'TOEIC Foundation', 1, 0.00, 10, 2, 3200000, 'Hệ thống hóa ngữ pháp trọng tâm và từ vựng giao tiếp văn phòng cơ bản.', 'DANG_MO'),
('KH_LT003_02', 'LT003', 'TOEIC Basic', 2, 250.00, 10, 2, 3600000, 'Luyện kỹ năng nghe Part 1-2 và đọc hiểu câu đơn, đoạn văn ngắn Part 5-6.', 'DANG_MO'),
('KH_LT003_03', 'LT003', 'TOEIC Intermediate', 3, 350.00, 10, 2, 4000000, 'Phát triển kỹ năng nghe hội thoại Part 3-4 và đọc hiểu email, thông báo Part 7.', 'DANG_MO'),
('KH_LT003_04', 'LT003', 'TOEIC Exam Preparation', 4, 450.00, 10, 2, 4500000, 'Giải đề tổng hợp format chuẩn ETS và mẹo tránh bẫy đạt mục tiêu TOEIC 550.', 'DANG_MO'),

-- LT004: TOEIC 0 – 750 (6 khóa)
('KH_LT004_01', 'LT004', 'TOEIC Foundation', 1, 0.00, 10, 2, 3200000, 'Xây dựng nền tảng từ vựng kinh tế - thương mại và các chủ điểm ngữ pháp cốt lõi.', 'DANG_MO'),
('KH_LT004_02', 'LT004', 'TOEIC Basic', 2, 250.00, 10, 2, 3600000, 'Nắm vững phương pháp nghe tranh, hỏi đáp và hoàn thành câu ngữ pháp.', 'DANG_MO'),
('KH_LT004_03', 'LT004', 'TOEIC Intermediate', 3, 350.00, 10, 2, 4000000, 'Kỹ thuật đọc tìm từ khóa (Scanning/Skimming) và nghe nắm bắt ý chính.', 'DANG_MO'),
('KH_LT004_04', 'LT004', 'TOEIC Upper-Intermediate', 4, 450.00, 10, 2, 4600000, 'Xử lý đoạn đọc kép (Double Passages) và phân tích câu suy luận trong bài nghe.', 'DANG_MO'),
('KH_LT004_05', 'LT004', 'TOEIC Advanced', 5, 550.00, 10, 2, 5200000, 'Chinh phục đoạn đọc ba (Triple Passages), từ vựng nâng cao và tốc độ phản xạ nhanh.', 'DANG_MO'),
('KH_LT004_06', 'LT004', 'TOEIC Exam Preparation', 6, 650.00, 10, 2, 5800000, 'Luyện đề chuyên sâu sát đề thi thật, tối ưu phân bổ thời gian đạt mục tiêu 750+.', 'DANG_MO'),

-- LT005: VSTEP 0 – B1 (4 khóa)
('KH_LT005_01', 'LT005', 'VSTEP Foundation', 1, 0.00, 12, 3, 3500000, 'Củng cố ngữ pháp tiếng Anh tổng quát và phát âm cơ bản theo định dạng VSTEP.', 'DANG_MO'),
('KH_LT005_02', 'LT005', 'VSTEP Basic', 2, 3.00, 12, 3, 3800000, 'Làm quen 4 phần thi VSTEP và kỹ thuật viết thư/email giao tiếp (Writing Task 1).', 'DANG_MO'),
('KH_LT005_03', 'LT005', 'VSTEP Intermediate', 3, 4.00, 12, 3, 4200000, 'Luyện nói tương tác xã hội, thảo luận giải pháp và viết bài luận ngắn (Task 2).', 'DANG_MO'),
('KH_LT005_04', 'LT005', 'VSTEP Exam Preparation', 4, 5.00, 12, 3, 4500000, 'Thi thử trên máy tính theo đúng cấu trúc đề VSTEP quốc gia đạt chuẩn Bậc 3 (B1).', 'DANG_MO'),

-- LT006: VSTEP 0 – B2 (6 khóa)
('KH_LT006_01', 'LT006', 'VSTEP Foundation', 1, 0.00, 12, 3, 3500000, 'Xây dựng nền tảng từ vựng và cấu trúc ngữ pháp vững chắc cho kỳ thi VSTEP.', 'DANG_MO'),
('KH_LT006_02', 'LT006', 'VSTEP Basic', 2, 3.00, 12, 3, 3800000, 'Rèn luyện kỹ năng nghe hội thoại ngắn và đọc hiểu văn bản thông dụng.', 'DANG_MO'),
('KH_LT006_03', 'LT006', 'VSTEP Intermediate', 3, 4.00, 12, 3, 4200000, 'Phát triển kỹ năng viết thư trang trọng/thân mật và trình bày quan điểm cá nhân.', 'DANG_MO'),
('KH_LT006_04', 'LT006', 'VSTEP Upper-Intermediate', 4, 5.50, 12, 3, 4800000, 'Kỹ thuật đọc bài học thuật dài, nghe bài giảng và lập luận phản biện chặt chẽ.', 'DANG_MO'),
('KH_LT006_05', 'LT006', 'VSTEP Advanced', 5, 6.50, 12, 3, 5200000, 'Nâng cao diễn đạt tự nhiên, sử dụng từ nối học thuật và xử lý chủ đề trừu tượng.', 'DANG_MO'),
('KH_LT006_06', 'LT006', 'VSTEP Exam Preparation', 6, 7.50, 12, 3, 5600000, 'Giải bộ đề thi thử VSTEP chuẩn Bậc 4 (B2), rèn tâm lý và chiến thuật phân bổ giờ.', 'DANG_MO');

-- ============================================================================
-- 4. PHÒNG HỌC & PHIẾU GIỮ CHỖ TRỰC TUYẾN
-- ============================================================================
INSERT INTO phong_hoc (MaPhong, TenPhong, SucChua, TrangThai) VALUES
('P101', 'Phòng A101 - Tầng 1', 18, 'SAN_SANG'),
('P102', 'Phòng A102 - Tầng 1', 16, 'SAN_SANG'),
('P201', 'Phòng B201 - Tầng 2', 20, 'SAN_SANG'),
('P202', 'Phòng B202 - Tầng 2 (Lab)', 18, 'SAN_SANG'),
('P301', 'Phòng C301 - Tầng 3', 15, 'BAO_TRI');

INSERT INTO dang_ky_giu_cho (MaGiuCho, MaKhoaHoc, HoTen, SoDienThoai, Email, NgayDangKy, HanKiemTra, TrangThai) VALUES
('GC_20261201_0001', 'KH_LT001_01', 'Bùi Gia Hân', '0939111222', 'han.bui@gmail.com', CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_DATE + INTERVAL '6 days', 'CHO_KIEM_TRA'),
('GC_20261201_0002', 'KH_LT003_01', 'Trương Minh Trí', '0939333444', 'tri.truong@gmail.com', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_DATE - INTERVAL '3 days', 'CHO_KIEM_TRA'),
('GC_20261201_0003', 'KH_LT001_02', 'Nguyễn Minh Khang', '0912000001', 'hv01@gmail.com', '2026-11-01 09:00:00', '2026-11-08', 'DA_TIEP_NHAN');

-- ============================================================================
-- 5. LỚP HỌC (4 LỚP ĐANG HỌC, 6 LỚP ĐÃ KẾT THÚC CHO K-MEANS, 1 LỚP SẮP MỞ)
-- ============================================================================
INSERT INTO lop_hoc (MaLop, MaKhoaHoc, MaPhong, MaGiangVien, TenLop, LichHocTuan, SiSoToiDa, NgayBatDau, NgayKetThuc, TrangThai) VALUES
-- 4 lớp đang học (mỗi lớp 11-12 học viên)
('LOP_20261201_0001', 'KH_LT001_02', 'P101', 'NS_20261201_GV01', 'IELTS55-Basic-K12', 'Thứ 2 - Thứ 4 - Thứ 6 (18:00 - 19:30)', 15, '2026-11-16', '2026-12-11', 'DANG_HOC'),
('LOP_20261201_0002', 'KH_LT003_02', 'P102', 'NS_20261201_GV03', 'TOEIC550-Basic-K08', 'Thứ 3 - Thứ 5 (19:30 - 21:00)', 15, '2026-11-17', '2026-12-17', 'DANG_HOC'),
('LOP_20261201_0003', 'KH_LT005_02', 'P201', 'NS_20261201_GV05', 'VSTEPB1-Basic-K05', 'Thứ 2 - Thứ 4 - Thứ 6 (19:45 - 21:15)', 15, '2026-11-16', '2026-12-11', 'DANG_HOC'),
('LOP_20261201_0004', 'KH_LT002_04', 'P202', 'NS_20261201_GV02', 'IELTS65-Upper-K04', 'Thứ 3 - Thứ 5 - Thứ 7 (18:00 - 19:30)', 15, '2026-11-17', '2026-12-12', 'DANG_HOC'),

-- 6 lớp đã kết thúc (mỗi giảng viên GV01..GV06 có 1 lớp lịch sử để K-means phân cụm)
('LOP_20261201_0005', 'KH_LT001_01', 'P101', 'NS_20261201_GV01', 'IELTS55-Found-K11', 'Thứ 2 - Thứ 4 - Thứ 6 (18:00 - 19:30)', 15, '2026-10-05', '2026-10-30', 'DA_KET_THUC'),
('LOP_20261201_0006', 'KH_LT002_03', 'P202', 'NS_20261201_GV02', 'IELTS65-Inter-K03', 'Thứ 3 - Thứ 5 - Thứ 7 (18:00 - 19:30)', 15, '2026-10-06', '2026-10-31', 'DA_KET_THUC'),
('LOP_20261201_0007', 'KH_LT003_01', 'P102', 'NS_20261201_GV03', 'TOEIC550-Found-K07', 'Thứ 3 - Thứ 5 (19:30 - 21:00)', 15, '2026-10-01', '2026-11-03', 'DA_KET_THUC'),
('LOP_20261201_0008', 'KH_LT004_06', 'P102', 'NS_20261201_GV04', 'TOEIC750-Prep-K02', 'Thứ 2 - Thứ 4 (18:00 - 19:30)', 15, '2026-10-05', '2026-11-04', 'DA_KET_THUC'),
('LOP_20261201_0009', 'KH_LT005_01', 'P201', 'NS_20261201_GV05', 'VSTEPB1-Found-K04', 'Thứ 2 - Thứ 4 - Thứ 6 (19:45 - 21:15)', 15, '2026-10-05', '2026-10-30', 'DA_KET_THUC'),
('LOP_20261201_0010', 'KH_LT006_01', 'P201', 'NS_20261201_GV06', 'VSTEPB2-Found-K02', 'Thứ 3 - Thứ 5 - Thứ 7 (19:45 - 21:15)', 15, '2026-10-06', '2026-10-31', 'DA_KET_THUC'),

-- 1 lớp sắp mở (dùng để test UC21 Xếp lớp mới)
('LOP_20261201_0011', 'KH_LT006_04', 'P201', 'NS_20261201_GV06', 'VSTEPB2-Upper-K01', 'Thứ 2 - Thứ 4 - Thứ 6 (18:00 - 19:30)', 15, '2026-12-21', '2027-01-15', 'SAP_MO');

-- ============================================================================
-- 6. SINH LỊCH HỌC CHI TIẾT CHO CÁC LỚP
-- ============================================================================
-- Lớp LOP_0001 (12 buổi, Thứ 2-4-6)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
SELECT
  'LH_20261201_01' || LPAD(i::text, 2, '0'),
  'LOP_20261201_0001',
  'NS_20261201_GV01',
  'P101',
  i,
  DATE '2026-11-16' + ((i - 1) / 3) * 7 + (CASE (i - 1) % 3 WHEN 0 THEN 0 WHEN 1 THEN 2 ELSE 4 END),
  TIME '18:00',
  TIME '19:30',
  CASE WHEN i = 6 THEN 'BAO_NGHI' ELSE 'BINH_THUONG' END,
  CASE WHEN i = 6 THEN 'Giảng viên bận hội thảo chuyên môn' ELSE NULL END
FROM generate_series(1, 12) AS s(i);

-- Lớp LOP_0002 (10 buổi, Thứ 3-5)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
SELECT
  'LH_20261201_02' || LPAD(i::text, 2, '0'),
  'LOP_20261201_0002',
  'NS_20261201_GV03',
  'P102',
  i,
  DATE '2026-11-17' + ((i - 1) / 2) * 7 + (CASE (i - 1) % 2 WHEN 0 THEN 0 ELSE 2 END),
  TIME '19:30',
  TIME '21:00',
  'BINH_THUONG',
  NULL
FROM generate_series(1, 10) AS s(i);

-- Lớp LOP_0003 (12 buổi, Thứ 2-4-6)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
SELECT
  'LH_20261201_03' || LPAD(i::text, 2, '0'),
  'LOP_20261201_0003',
  'NS_20261201_GV05',
  'P201',
  i,
  DATE '2026-11-16' + ((i - 1) / 3) * 7 + (CASE (i - 1) % 3 WHEN 0 THEN 0 WHEN 1 THEN 2 ELSE 4 END),
  TIME '19:45',
  TIME '21:15',
  'BINH_THUONG',
  NULL
FROM generate_series(1, 12) AS s(i);

-- Lớp LOP_0004 (12 buổi, Thứ 3-5-7)
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
SELECT
  'LH_20261201_04' || LPAD(i::text, 2, '0'),
  'LOP_20261201_0004',
  'NS_20261201_GV02',
  'P202',
  i,
  DATE '2026-11-17' + ((i - 1) / 3) * 7 + (CASE (i - 1) % 3 WHEN 0 THEN 0 WHEN 1 THEN 2 ELSE 4 END),
  TIME '18:00',
  TIME '19:30',
  'BINH_THUONG',
  NULL
FROM generate_series(1, 12) AS s(i);

-- Lịch mẫu (4 buổi đại diện) cho 6 lớp đã kết thúc LOP_0005..LOP_0010 & lớp sắp mở LOP_0011
INSERT INTO lich_hoc (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
SELECT
  'LH_20261201_' || LPAD(lop_idx::text, 2, '0') || LPAD(b::text, 2, '0'),
  'LOP_20261201_' || LPAD(lop_idx::text, 4, '0'),
  CASE lop_idx
    WHEN 5 THEN 'NS_20261201_GV01'
    WHEN 6 THEN 'NS_20261201_GV02'
    WHEN 7 THEN 'NS_20261201_GV03'
    WHEN 8 THEN 'NS_20261201_GV04'
    WHEN 9 THEN 'NS_20261201_GV05'
    WHEN 10 THEN 'NS_20261201_GV06'
    ELSE 'NS_20261201_GV06'
  END,
  CASE lop_idx WHEN 5 THEN 'P101' WHEN 6 THEN 'P202' WHEN 7 THEN 'P102' WHEN 8 THEN 'P102' ELSE 'P201' END,
  b,
  CASE WHEN lop_idx = 11 THEN DATE '2026-12-21' + (b - 1) * 2 ELSE DATE '2026-10-05' + (b - 1) * 2 END,
  TIME '18:00',
  TIME '19:30',
  'BINH_THUONG',
  NULL
FROM generate_series(5, 11) AS lop_idx,
     generate_series(1, 4) AS b;

-- ============================================================================
-- 7. 52 HỌC VIÊN (HV01 -> HV49 CÓ TÀI KHOẢN hv01 -> hv49; HV50 -> HV52 CHƯA CẤP TK)
-- ============================================================================
INSERT INTO tai_khoan (MaTaiKhoan, MaVaiTro, TenDangNhap, MatKhau, TrangThai)
SELECT
  'TK_20261201_HV' || LPAD(i::text, 2, '0'),
  'HOC_VIEN',
  'hv' || LPAD(i::text, 2, '0'),
  crypt('123456', gen_salt('bf', 10)),
  CASE WHEN i = 47 THEN 'DA_KHOA' ELSE 'HOAT_DONG' END
FROM generate_series(1, 49) AS s(i);

WITH ds_ten AS (
  SELECT * FROM (VALUES
    (1,  'Nguyễn Minh Khang',     '2004-03-10', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (2,  'Trần Thị Thanh Trúc',   '2005-07-22', 'NU',  'Cái Răng, Cần Thơ'),
    (3,  'Lê Hoàng Nam',          '2003-11-15', 'NAM', 'Bình Thủy, Cần Thơ'),
    (4,  'Phạm Ngọc Mai',         '2004-05-08', 'NU',  'Ô Môn, Cần Thơ'),
    (5,  'Đỗ Văn Tuấn',           '2002-09-19', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (6,  'Võ Thị Bảo Ngọc',       '2004-08-12', 'NU',  'Ninh Kiều, Cần Thơ'),
    (7,  'Huỳnh Tấn Phát',        '2003-04-25', 'NAM', 'Bình Thủy, Cần Thơ'),
    (8,  'Lý Mỹ Duyên',           '2005-01-30', 'NU',  'Cái Răng, Cần Thơ'),
    (9,  'Phan Gia Bảo',          '2004-02-14', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (10, 'Đặng Thị Kim Ngân',     '2005-06-19', 'NU',  'Cái Răng, Cần Thơ'),
    (11, 'Lương Minh Quân',       '2003-10-02', 'NAM', 'Bình Thủy, Cần Thơ'),
    (12, 'Tô Ngọc Khánh Vy',      '2004-12-25', 'NU',  'Ninh Kiều, Cần Thơ'),
    (13, 'Bùi Quốc Thịnh',        '2002-07-11', 'NAM', 'Ô Môn, Cần Thơ'),
    (14, 'Hồ Thị Phương Thảo',    '2004-09-03', 'NU',  'Phong Điền, Cần Thơ'),
    (15, 'Ngô Thanh Tùng',        '2003-01-28', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (16, 'Dương Hải Yến',         '2005-04-17', 'NU',  'Cái Răng, Cần Thơ'),
    (17, 'Trịnh Hoàng Phúc',      '2004-08-30', 'NAM', 'Bình Thủy, Cần Thơ'),
    (18, 'Vũ Lê Minh Châu',       '2005-11-09', 'NU',  'Ninh Kiều, Cần Thơ'),
    (19, 'Mai Văn Trọng',         '2003-05-21', 'NAM', 'Thốt Nốt, Cần Thơ'),
    (20, 'Châu Thị Cẩm Tú',       '2004-03-16', 'NU',  'Ninh Kiều, Cần Thơ'),
    (21, 'Đinh Công Minh',        '2003-12-04', 'NAM', 'Cái Răng, Cần Thơ'),
    (22, 'Lâm Ngọc Bích',         '2004-06-27', 'NU',  'Ninh Kiều, Cần Thơ'),
    (23, 'Trương Tấn Đạt',        '2002-10-13', 'NAM', 'Bình Thủy, Cần Thơ'),
    (24, 'Nguyễn Thùy Linh',      '2005-02-18', 'NU',  'Ninh Kiều, Cần Thơ'),
    (25, 'Phạm Đức Anh',          '2004-07-05', 'NAM', 'Cái Răng, Cần Thơ'),
    (26, 'Trần Khánh Huyền',      '2005-09-29', 'NU',  'Ninh Kiều, Cần Thơ'),
    (27, 'Lê Quang Khải',         '2003-03-22', 'NAM', 'Ô Môn, Cần Thơ'),
    (28, 'Võ Phương Anh',         '2004-11-11', 'NU',  'Bình Thủy, Cần Thơ'),
    (29, 'Hoàng Gia Huy',         '2003-08-07', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (30, 'Đặng Minh Thư',         '2005-05-14', 'NU',  'Cái Răng, Cần Thơ'),
    (31, 'Nguyễn Hữu Nghĩa',      '2002-12-19', 'NAM', 'Phong Điền, Cần Thơ'),
    (32, 'Bùi Thanh Tâm',         '2004-04-02', 'NU',  'Ninh Kiều, Cần Thơ'),
    (33, 'Phan Nhật Hào',         '2003-09-26', 'NAM', 'Bình Thủy, Cần Thơ'),
    (34, 'Lý Thu Trang',          '2005-01-08', 'NU',  'Ninh Kiều, Cần Thơ'),
    (35, 'Trịnh Minh Triết',      '2004-06-15', 'NAM', 'Cái Răng, Cần Thơ'),
    (36, 'Hồ Ngọc Lan Anh',       '2004-10-21', 'NU',  'Ninh Kiều, Cần Thơ'),
    (37, 'Ngô Quốc Khánh',        '2003-02-09', 'NAM', 'Bình Thủy, Cần Thơ'),
    (38, 'Dương Thảo Nguyên',     '2005-08-24', 'NU',  'Ninh Kiều, Cần Thơ'),
    (39, 'Tô Hoàng Long',         '2002-11-30', 'NAM', 'Ô Môn, Cần Thơ'),
    (40, 'Vũ Kim Oanh',           '2004-05-17', 'NU',  'Cái Răng, Cần Thơ'),
    (41, 'Mai Thanh Phong',       '2003-07-12', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (42, 'Châu Bảo Trâm',         '2005-03-04', 'NU',  'Bình Thủy, Cần Thơ'),
    (43, 'Đinh Nhật Trường',      '2004-09-18', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (44, 'Lâm Thị Mỹ Hạnh',       '2004-01-25', 'NU',  'Cái Răng, Cần Thơ'),
    (45, 'Trương Vĩnh Khang',     '2003-06-06', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (46, 'Nguyễn Quỳnh Như',      '2005-12-12', 'NU',  'Bình Thủy, Cần Thơ'),
    (47, 'Phạm Tuấn Kiệt',        '2003-04-28', 'NAM', 'Ninh Kiều, Cần Thơ'),
    (48, 'Trần Hải Đăng',         '2002-08-14', 'NAM', 'Cái Răng, Cần Thơ'),
    (49, 'Lê Thị Yến Nhi',        '2004-10-03', 'NU',  'Ninh Kiều, Cần Thơ'),
    (50, 'Võ Minh Triết',         '2004-07-19', 'NAM', 'Bình Thủy, Cần Thơ'),
    (51, 'Huỳnh Ngọc Diệp',       '2005-02-27', 'NU',  'Ninh Kiều, Cần Thơ'),
    (52, 'Đỗ Hoàng Phúc',         '2003-11-05', 'NAM', 'Cái Răng, Cần Thơ')
  ) AS t(idx, hoten, ngaysinh, gioitinh, diachi)
)
INSERT INTO hoc_vien (MaHocVien, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi, TrangThai)
SELECT
  'HV_20261201_' || LPAD(idx::text, 4, '0'),
  CASE WHEN idx <= 49 THEN 'TK_20261201_HV' || LPAD(idx::text, 2, '0') ELSE NULL END,
  hoten,
  ngaysinh::date,
  gioitinh,
  '091200' || LPAD(idx::text, 4, '0'),
  'hv' || LPAD(idx::text, 2, '0') || '@gmail.com',
  diachi,
  'HOAT_DONG'
FROM ds_ten;

-- ============================================================================
-- 8. KẾT QUẢ KIỂM TRA ĐẦU VÀO (HV01 -> HV51; HV52 CHƯA KIỂM TRA ĐẦU VÀO)
-- ============================================================================
INSERT INTO kiem_tra_dau_vao (MaKetQuaDauVao, MaHocVien, MaGiuCho, MaNhanSu, DiemNghe, DiemNoi, DiemDoc, DiemViet, NgayKiemTra)
SELECT
  'KTDV_20261201_' || LPAD(i::text, 4, '0'),
  'HV_20261201_' || LPAD(i::text, 4, '0'),
  CASE WHEN i = 1 THEN 'GC_20261201_0003' ELSE NULL END,
  'NS_20261201_DT01',
  CASE
    WHEN i BETWEEN 1 AND 12 THEN 3.50
    WHEN i BETWEEN 13 AND 24 THEN 280.00
    WHEN i BETWEEN 25 AND 36 THEN 3.50
    WHEN i BETWEEN 37 AND 47 THEN 5.00
    WHEN i = 48 THEN 660.00
    WHEN i = 49 THEN 460.00
    WHEN i = 50 THEN 5.50
    ELSE 5.50
  END,
  CASE
    WHEN i BETWEEN 13 AND 24 OR i IN (48, 49) THEN NULL -- TOEIC 2 kỹ năng (Nói/Viết = NULL)
    WHEN i BETWEEN 1 AND 12 THEN 3.00
    WHEN i BETWEEN 25 AND 36 THEN 3.50
    WHEN i BETWEEN 37 AND 47 THEN 5.00
    ELSE 5.50
  END,
  CASE
    WHEN i BETWEEN 1 AND 12 THEN 3.50
    WHEN i BETWEEN 13 AND 24 THEN 270.00
    WHEN i BETWEEN 25 AND 36 THEN 3.50
    WHEN i BETWEEN 37 AND 47 THEN 5.50
    WHEN i = 48 THEN 650.00
    WHEN i = 49 THEN 470.00
    WHEN i = 50 THEN 6.00
    ELSE 5.50
  END,
  CASE
    WHEN i BETWEEN 13 AND 24 OR i IN (48, 49) THEN NULL -- TOEIC 2 kỹ năng
    WHEN i BETWEEN 1 AND 12 THEN 3.00
    WHEN i BETWEEN 25 AND 36 THEN 3.00
    WHEN i BETWEEN 37 AND 47 THEN 5.00
    ELSE 5.50
  END,
  DATE '2026-11-01' + (i % 10)
FROM generate_series(1, 51) AS s(i);

-- ============================================================================
-- 9. ĐĂNG KÝ LỘ TRÌNH (51 HỒ SƠ: DK01 -> DK51)
-- ============================================================================
INSERT INTO dang_ky_lo_trinh (MaDangKy, MaHocVien, MaKetQuaDauVao, MaLoTrinh, ThuTuKhoaBatDau, LyDoChonKhoa, TongHocPhi, TrangThaiHocPhi, KetQuaTongThe, TrangThaiHocTap, NgayDangKy)
SELECT
  'DK_20261201_' || LPAD(i::text, 4, '0'),
  'HV_20261201_' || LPAD(i::text, 4, '0'),
  'KTDV_20261201_' || LPAD(i::text, 4, '0'),
  CASE
    WHEN i BETWEEN 1 AND 12 THEN 'LT001'
    WHEN i BETWEEN 13 AND 24 THEN 'LT003'
    WHEN i BETWEEN 25 AND 36 THEN 'LT005'
    WHEN i BETWEEN 37 AND 47 THEN 'LT002'
    WHEN i = 48 THEN 'LT004'
    WHEN i = 49 THEN 'LT003'
    ELSE 'LT006'
  END,
  CASE
    WHEN i BETWEEN 1 AND 8 THEN 1    -- Bắt đầu từ Foundation, đã xong khóa 1 và lên khóa 2
    WHEN i BETWEEN 9 AND 12 THEN 2   -- Vào thẳng Basic LT001
    WHEN i BETWEEN 13 AND 20 THEN 1  -- Bắt đầu từ Foundation LT003, đã xong khóa 1 lên khóa 2
    WHEN i BETWEEN 21 AND 24 THEN 2  -- Vào thẳng Basic LT003
    WHEN i BETWEEN 25 AND 32 THEN 1  -- Bắt đầu từ Foundation LT005, đã xong khóa 1 lên khóa 2
    WHEN i BETWEEN 33 AND 36 THEN 2  -- Vào thẳng Basic LT005
    WHEN i BETWEEN 37 AND 44 THEN 3  -- Bắt đầu từ Intermediate LT002, đã xong khóa 3 lên khóa 4
    WHEN i BETWEEN 45 AND 47 THEN 4  -- Vào thẳng Upper-Intermediate LT002
    WHEN i = 48 THEN 6               -- Học thẳng khóa cuối LT004 (đã xong khóa 6, chờ nhập điểm cuối lộ trình UC22)
    WHEN i = 49 THEN 4               -- Đã hoàn thành toàn bộ LT003
    ELSE 4                           -- HV50 (đã đóng tiền chờ xếp lớp UC21) & HV51 (chưa đóng tiền chờ UC25)
  END,
  NULL,
  CASE
    WHEN i BETWEEN 1 AND 8 THEN 21000000
    WHEN i BETWEEN 9 AND 12 THEN 16500000
    WHEN i BETWEEN 13 AND 20 THEN 15300000
    WHEN i BETWEEN 21 AND 24 THEN 12100000
    WHEN i BETWEEN 25 AND 32 THEN 16000000
    WHEN i BETWEEN 33 AND 36 THEN 12500000
    WHEN i BETWEEN 37 AND 44 THEN 26000000
    WHEN i BETWEEN 45 AND 47 THEN 20500000
    WHEN i = 48 THEN 5800000
    WHEN i = 49 THEN 4500000
    ELSE 15600000
  END,
  CASE WHEN i = 51 THEN 'CHUA_DONG' ELSE 'DA_DONG_DU' END,
  CASE WHEN i = 49 THEN 615.00 ELSE NULL END,
  CASE
    WHEN i = 36 THEN 'THOI_HOC'
    WHEN i = 49 THEN 'HOAN_THANH'
    WHEN i = 51 THEN 'CHO_THANH_TOAN'
    ELSE 'DANG_HOC'
  END,
  DATE '2026-10-01' + (i % 15)
FROM generate_series(1, 51) AS s(i);

-- ============================================================================
-- 10. GIAO DỊCH TÀI CHÍNH (50 PHIẾU THU + 1 BÚT TOÁN ĐIỀU CHỈNH)
-- ============================================================================
INSERT INTO giao_dich_tai_chinh (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo, NgayGiaoDich)
SELECT
  'TX_20261201_' || LPAD(i::text, 4, '0'),
  'DK_20261201_' || LPAD(i::text, 4, '0'),
  'NS_20261201_KT01',
  NULL,
  'THU_HOC_PHI',
  CASE
    WHEN i BETWEEN 1 AND 8 THEN 21000000
    WHEN i BETWEEN 9 AND 12 THEN 16500000
    WHEN i BETWEEN 13 AND 20 THEN 15300000
    WHEN i BETWEEN 21 AND 24 THEN 12100000
    WHEN i BETWEEN 25 AND 32 THEN 16000000
    WHEN i BETWEEN 33 AND 36 THEN 12500000
    WHEN i BETWEEN 37 AND 44 THEN 26000000
    WHEN i BETWEEN 45 AND 47 THEN 20500000
    WHEN i = 48 THEN 5800000
    WHEN i = 49 THEN 4500000
    ELSE 15400000 -- HV50 thu thiếu 200k ở phiếu gốc, bổ sung ở bút toán điều chỉnh bên dưới
  END,
  CASE WHEN i % 2 = 0 THEN 'CHUYEN_KHOAN' ELSE 'TIEN_MAT' END,
  'BL_20261201_' || LPAD(i::text, 4, '0'),
  'Thu học phí trọn gói theo lộ trình đăng ký',
  TIMESTAMP '2026-10-02 09:00:00' + (i || ' hours')::interval
FROM generate_series(1, 50) AS s(i);

INSERT INTO giao_dich_tai_chinh (MaGiaoDich, MaDangKy, MaNhanVien, MaGiaoDichGoc, LoaiGiaoDich, SoTien, HinhThuc, SoBienLai, LyDo, NgayGiaoDich) VALUES
('TX_20261201_0051', 'DK_20261201_0050', 'NS_20261201_KT01', 'TX_20261201_0050', 'DIEU_CHINH', 200000, 'CHUYEN_KHOAN', 'BL_20261201_0051', 'Bút toán điều chỉnh bổ sung đủ 15.600.000đ theo biểu phí LT006', '2026-12-05 10:30:00');

-- ============================================================================
-- 11. XẾP LỚP & GHI DANH (4 LỚP ĐANG HỌC + 6 LỚP ĐÃ KẾT THÚC)
-- ============================================================================
-- A. Ghi danh hiện tại vào 4 lớp DANG_HOC (47 lượt: 46 DANG_HOC + 1 DA_THOI_HOC)
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT
  'GD_20261201_' || LPAD(i::text, 4, '0'),
  'DK_20261201_' || LPAD(i::text, 4, '0'),
  CASE
    WHEN i BETWEEN 1 AND 12 THEN 'LOP_20261201_0001'  -- 12 học viên
    WHEN i BETWEEN 13 AND 24 THEN 'LOP_20261201_0002' -- 12 học viên
    WHEN i BETWEEN 25 AND 36 THEN 'LOP_20261201_0003' -- 11 học viên đang học + HV36 đã thôi học
    ELSE 'LOP_20261201_0004'                          -- 11 học viên (HV37..HV47)
  END,
  DATE '2026-11-12',
  CASE WHEN i = 36 THEN 'DA_THOI_HOC' ELSE 'DANG_HOC' END
FROM generate_series(1, 47) AS s(i);

-- B. Ghi danh lịch sử tại 6 lớp DA_KET_THUC (34 lượt để GV01..GV06 đều có dữ liệu K-means)
-- LOP_0005 (GV01): HV01..HV08
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0005', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM generate_series(1, 8) AS s(i);

-- LOP_0006 (GV02): HV37..HV44
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0006', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM generate_series(37, 44) AS s(i);

-- LOP_0007 (GV03): HV13..HV16
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0007', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM generate_series(13, 16) AS s(i);

-- LOP_0008 (GV04): HV17..HV20 + HV48 + HV49 (6 học viên)
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0008', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM unnest(ARRAY[17, 18, 19, 20, 48, 49]) AS i;

-- LOP_0009 (GV05): HV25..HV28
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0009', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM generate_series(25, 28) AS s(i);

-- LOP_0010 (GV06): HV29..HV32
INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, NgayGhiDanh, TrangThai)
SELECT 'GD_20261201_' || LPAD((100 + i)::text, 4, '0'), 'DK_20261201_' || LPAD(i::text, 4, '0'), 'LOP_20261201_0010', DATE '2026-10-01', 'DA_HOAN_THANH'
FROM generate_series(29, 32) AS s(i);

-- ============================================================================
-- 12. ĐIỂM DANH (CHO CẢ LỚP ĐANG HỌC VÀ LỚP ĐÃ KẾT THÚC)
-- ============================================================================
-- Điểm danh 4 buổi đầu cho 47 học viên ở 4 lớp DANG_HOC
INSERT INTO diem_danh (MaLichHoc, MaGhiDanh, TrangThai, GhiChu)
SELECT
  'LH_20261201_' ||
    CASE
      WHEN i BETWEEN 1 AND 12 THEN '01'
      WHEN i BETWEEN 13 AND 24 THEN '02'
      WHEN i BETWEEN 25 AND 36 THEN '03'
      ELSE '04'
    END || LPAD(b::text, 2, '0'),
  'GD_20261201_' || LPAD(i::text, 4, '0'),
  CASE
    WHEN (i + b) % 11 = 0 THEN 'VANG_CO_PHEP'
    WHEN (i + b) % 13 = 0 THEN 'DI_TRE'
    WHEN i = 36 AND b >= 3 THEN 'VANG_KHONG_PHEP'
    ELSE 'CO_MAT'
  END,
  CASE WHEN (i + b) % 11 = 0 THEN 'Học viên xin phép nghỉ' ELSE NULL END
FROM generate_series(1, 47) AS s(i),
     generate_series(1, 4) AS b;

-- Điểm danh 4 buổi lịch sử cho 34 lượt ghi danh ở 6 lớp DA_KET_THUC (tạo độ phân hóa chuyên cần cho K-means)
INSERT INTO diem_danh (MaLichHoc, MaGhiDanh, TrangThai, GhiChu)
SELECT
  'LH_20261201_' ||
    CASE
      WHEN i BETWEEN 1 AND 8 THEN '05'
      WHEN i BETWEEN 37 AND 44 THEN '06'
      WHEN i BETWEEN 13 AND 16 THEN '07'
      WHEN i IN (17, 18, 19, 20, 48, 49) THEN '08'
      WHEN i BETWEEN 25 AND 28 THEN '09'
      ELSE '10'
    END || LPAD(b::text, 2, '0'),
  'GD_20261201_' || LPAD((100 + i)::text, 4, '0'),
  CASE
    -- GV01 & GV05: chuyên cần cao (~97%)
    WHEN i BETWEEN 1 AND 8 OR i BETWEEN 25 AND 28 THEN 'CO_MAT'
    -- GV02 & GV03: chuyên cần khá (~87%)
    WHEN i BETWEEN 37 AND 44 OR i BETWEEN 13 AND 16 THEN
      CASE WHEN b = 4 AND i % 2 = 0 THEN 'VANG_CO_PHEP' ELSE 'CO_MAT' END
    -- GV04 & GV06: chuyên cần thấp (~65%)
    ELSE
      CASE WHEN b IN (3, 4) AND i % 2 = 1 THEN 'VANG_KHONG_PHEP' ELSE 'CO_MAT' END
  END,
  NULL
FROM unnest(ARRAY[1,2,3,4,5,6,7,8, 13,14,15,16, 17,18,19,20, 25,26,27,28, 29,30,31,32, 37,38,39,40,41,42,43,44, 48,49]) AS i,
     generate_series(1, 4) AS b;

-- ============================================================================
-- 13. KẾT QUẢ HỌC TẬP & PHIẾU ĐÁNH GIÁ CUỐI KHÓA
-- ============================================================================
-- Kết quả 34 lượt lớp đã kết thúc (phân hóa rõ DAT / CHUA_DAT cho 6 giảng viên)
INSERT INTO ket_qua_hoc_tap (MaGhiDanh, DiemNghe, DiemNoi, DiemDoc, DiemViet, NhanXet, KetQua, NgayDanhGia)
SELECT
  'GD_20261201_' || LPAD((100 + i)::text, 4, '0'),
  CASE
    WHEN i IN (13,14,15,16, 17,18,19,20, 48,49) THEN 290.00 -- TOEIC
    ELSE 5.00
  END,
  CASE
    WHEN i IN (13,14,15,16, 17,18,19,20, 48,49) THEN NULL   -- TOEIC 2 kỹ năng
    ELSE 4.50
  END,
  CASE
    WHEN i IN (13,14,15,16, 17,18,19,20, 48,49) THEN 285.00 -- TOEIC
    ELSE 5.00
  END,
  CASE
    WHEN i IN (13,14,15,16, 17,18,19,20, 48,49) THEN NULL   -- TOEIC 2 kỹ năng
    ELSE 4.50
  END,
  CASE
    WHEN i IN (19, 20, 31, 32, 44) THEN 'Cần củng cố thêm từ vựng và tham gia đầy đủ các buổi học.'
    ELSE 'Hoàn thành tốt mục tiêu khóa học, đủ điều kiện học tiếp.'
  END,
  CASE
    -- GV01 & GV05: 100% DAT; GV02 & GV03: 87.5% DAT; GV04 & GV06: 50-66% DAT
    WHEN i IN (19, 20, 31, 32, 44) THEN 'CHUA_DAT'
    ELSE 'DAT'
  END,
  DATE '2026-11-05'
FROM unnest(ARRAY[1,2,3,4,5,6,7,8, 13,14,15,16, 17,18,19,20, 25,26,27,28, 29,30,31,32, 37,38,39,40,41,42,43,44, 48,49]) AS i;

-- Phiếu đánh giá giảng viên từ 34 lượt lớp đã kết thúc (các lớp DANG_HOC để trống để hv01..hv46 demo gửi đánh giá UC32)
INSERT INTO phieu_danh_gia (MaDanhGia, MaGhiDanh, DiemGiangVien, DiemChatLuong, GopY, NgayGui)
SELECT
  'DG_20261201_' || LPAD(i::text, 4, '0'),
  'GD_20261201_' || LPAD((100 + i)::text, 4, '0'),
  CASE
    -- GV01 & GV05: Nhóm Hiệu quả cao (4.80 - 4.95)
    WHEN i BETWEEN 1 AND 8 OR i BETWEEN 25 AND 28 THEN 4.90
    -- GV02 & GV03: Nhóm Đạt chuẩn (3.85 - 4.10)
    WHEN i BETWEEN 37 AND 44 OR i BETWEEN 13 AND 16 THEN 4.00
    -- GV04 & GV06: Nhóm Cần cải thiện (2.50 - 2.80)
    ELSE 2.65
  END,
  CASE
    WHEN i BETWEEN 1 AND 8 OR i BETWEEN 25 AND 28 THEN 4.85
    WHEN i BETWEEN 37 AND 44 OR i BETWEEN 13 AND 16 THEN 4.05
    ELSE 2.80
  END,
  CASE
    WHEN i BETWEEN 1 AND 8 OR i BETWEEN 25 AND 28 THEN 'Giảng viên nhiệt tình, phương pháp dễ hiểu, sửa bài rất chi tiết.'
    WHEN i BETWEEN 37 AND 44 OR i BETWEEN 13 AND 16 THEN 'Nội dung bám sát đề thi, tốc độ giảng dạy vừa phải.'
    ELSE 'Cần giải thích chậm hơn ở các phần ngữ pháp khó và tăng tương tác lớp.'
  END,
  TIMESTAMP '2026-11-06 10:00:00' + (i || ' minutes')::interval
FROM unnest(ARRAY[1,2,3,4,5,6,7,8, 13,14,15,16, 17,18,19,20, 25,26,27,28, 29,30,31,32, 37,38,39,40,41,42,43,44, 48,49]) AS i;

-- ============================================================================
-- 14. ĐƠN THÔI HỌC (1 ĐƠN ĐÃ DUYỆT CHỜ HOÀN PHÍ + 1 ĐƠN CHỜ DUYỆT) & NHẬT KÝ
-- ============================================================================
INSERT INTO don_thoi_hoc (MaDon, MaDangKy, LyDo, NgayGui, MaNhanSuDuyet, NgayDuyet, TrangThai) VALUES
('DON_20261201_0001', 'DK_20261201_0036', 'Chuyển công tác sang tỉnh khác không thể tiếp tục học trực tiếp tại trung tâm.', '2026-11-28', 'NS_20261201_DT01', '2026-11-29', 'DA_DUYET'),
('DON_20261201_0002', 'DK_20261201_0035', 'Trùng lịch thực tập tốt nghiệp toàn thời gian tại doanh nghiệp.', CURRENT_DATE, NULL, NULL, 'CHO_DUYET');

INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo, ThoiGian) VALUES
('TK_20261201_NS01', 'CAP_NHAT_CAU_HINH', 'cau_hinh_he_thong', 'HAN_GIU_CHO_NGAY', 'Khởi tạo thời hạn giữ chỗ trực tuyến 7 ngày theo quy định tuyển sinh.', '2026-11-01 08:00:00'),
('TK_20261201_NS01', 'KHOA_TAI_KHOAN', 'tai_khoan', 'TK_20261201_HV47', 'Tạm khóa tài khoản học viên theo yêu cầu xác minh thông tin.', '2026-12-02 14:15:00'),
('TK_20261201_DT01', 'GHI_DE_KHOA_HOC', 'dang_ky_lo_trinh', 'DK_20261201_0009', 'Học viên có chứng chỉ nền tảng tương đương, xếp bắt đầu từ IELTS Basic.', '2026-11-05 10:20:00');