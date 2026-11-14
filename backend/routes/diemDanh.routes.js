const express = require('express');
const router = express.Router();
const diemDanhController = require('../controllers/diemDanh.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), diemDanhController.getAllDiemDanh);
router.get('/session/:buoiHocId', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), diemDanhController.getBangDiemDanhTheoBuoi);
router.post('/', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), diemDanhController.luuDiemDanhBuoiHoc);

module.exports = router;