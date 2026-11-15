const express = require('express');
const router = express.Router();
const authRoutes = require('../routes/auth.routes');
const nhanVienRoutes = require('./nhanVien.routes');
const hocVienRoutes = require('./hocVien.routes');
const phongHocRoutes = require('./phongHoc.routes');
const khoaHocRoutes = require('./khoaHoc.routes');
const loTrinhRoutes = require('./loTrinh.routes');
const lopHocRoutes = require('./lopHoc.routes');
const tuyenSinhRoutes = require('./tuyenSinh.routes');
// Xác thực, nhân sự và học viên
router.use('/auth', authRoutes);
router.use('/employees', nhanVienRoutes);
router.use('/students', hocVienRoutes);
// Tổ chức đào tạo
router.use('/rooms', phongHocRoutes);
router.use('/course', khoaHocRoutes);
router.use('/map', loTrinhRoutes);
router.use('/class', lopHocRoutes);
// Quy trình đào tạo và học phí
router.use('/admissions', tuyenSinhRoutes);
router.use('/fee', require('./hocPhi.routes'));
router.use('/attention', require('./diemDanh.routes') );
router.use('/attention', require('./ketQua.routes') );
router.use('/schedule-changes', require('./lichPhatSinh.routes'));
router.use('/academic-changes', require('./bienDongHocTap.routes'));
router.use('/attendance-logs', require('./chamCong.routes'));
router.use('/payrolls', require('./bangLuong.routes'));
router.use('/reports', require('./baoCao.routes'));
router.use('/notifications', require('./thongBao.routes'));



module.exports = router;