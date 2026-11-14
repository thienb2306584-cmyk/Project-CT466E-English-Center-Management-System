const express = require('express');
const router = express.Router();
const authRoutes = require('../routes/auth.routes');
const nhanVienRoutes = require('./nhanVien.routes');
const hocVienRoutes = require('./hocVien.routes');


router.use('/auth', authRoutes);
router.use('/employees', nhanVienRoutes);
router.use('/students', hocVienRoutes);


module.exports = router;