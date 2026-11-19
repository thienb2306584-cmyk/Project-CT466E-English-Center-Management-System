const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const nhanVienRoutes = require('./nhanVien.routes');
const hocVienRoutes = require('./hocVien.routes');
const phongHocRoutes = require('./phongHoc.routes');
const khoaHocRoutes = require('./khoaHoc.routes');
const loTrinhRoutes = require('./loTrinh.routes');
const lopHocRoutes = require('./lopHoc.routes');
const tuyenSinhRoutes = require('./tuyenSinh.routes');

// 1. Xác thực, nhân sự và học viên
router.use('/auth', authRoutes);
router.use('/employees', nhanVienRoutes);
router.use('/students', hocVienRoutes);

// 2. Tổ chức đào tạo
router.use('/rooms', phongHocRoutes);
router.use('/courses', khoaHocRoutes);
router.use('/roadmaps', loTrinhRoutes);
router.use('/classes', lopHocRoutes);

// 3. Quy trình tuyển sinh, học phí và học tập
router.use('/enrollments', tuyenSinhRoutes);
router.use('/fees', require('./hocPhi.routes'));
router.use('/attendance', require('./diemDanh.routes'));
router.use('/results', require('./ketQua.routes'));

// 4. Biến động lịch học, nhân sự, lương, báo cáo và thông báo
router.use('/schedule-changes', require('./lichPhatSinh.routes'));
router.use('/academic-changes', require('./bienDongHocTap.routes'));
router.use('/attendance-logs', require('./chamCong.routes'));
router.use('/payrolls', require('./bangLuong.routes'));
router.use('/reports', require('./baoCao.routes'));
router.use('/notifications', require('./thongBao.routes'));

module.exports = router;