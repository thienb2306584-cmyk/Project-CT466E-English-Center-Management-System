const express = require('express');
const router = express.Router();
const tuyenSinhController = require('../controllers/tuyenSinh.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan'), tuyenSinhController.getAllDangKyLoTrinh);
router.post('/', authorizeRoles('Admin', 'DaoTao'), tuyenSinhController.createDangKyLoTrinh);

router.get('/recommendations', authorizeRoles('Admin', 'DaoTao'), tuyenSinhController.deXuatKhoaHocTheoDiem);

router.get('/enroll', authorizeRoles('Admin', 'DaoTao', 'GiangVien'), tuyenSinhController.getAllGhiDanh);
router.post('/enroll', authorizeRoles('Admin', 'DaoTao'), tuyenSinhController.ghiDanhVaoLop);

module.exports = router;