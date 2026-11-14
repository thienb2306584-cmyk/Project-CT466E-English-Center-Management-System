const express = require('express');
const router = express.Router();
const authRoutes = require('../routes/auth.routes');
const nhanVienRoutes = require('./nhanVien.routes');
const hocVienRoutes = require('./hocVien.routes');
const phongHocRoutes = require('./phongHoc.routes');
const khoaHocRoutes = require('./khoaHoc.routes');
const loTrinhRoutes = require('./loTrinh.routes');
const lopHocRoutes = require('./lopHoc.routes');
// Xác thực, nhân sự và học viên
router.use('/auth', authRoutes);
router.use('/employees', nhanVienRoutes);
router.use('/students', hocVienRoutes);

router.use('/rooms', phongHocRoutes);
router.use('/course', khoaHocRoutes);
router.use('/map', loTrinhRoutes);
router.use('/class', lopHocRoutes);


module.exports = router;