const express = require('express');
const router = express.Router();
const tuyenSinhController = require('../controllers/tuyenSinh.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan'), tuyenSinhController.getAllDangKyLoTrinh);
router.post('/', authorizeRoles('Admin', 'DaoTao'), tuyenSinhController.createDangKyLoTrinh);
router.post('/enroll', authorizeRoles('Admin', 'DaoTao'), tuyenSinhController.ghiDanhVaoLop);

module.exports = router;