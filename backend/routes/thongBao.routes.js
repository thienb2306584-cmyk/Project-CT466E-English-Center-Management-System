const express = require('express');
const router = express.Router();
const thongBaoController = require('../controllers/thongBao.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan', 'GiangVien', 'HocVien'), thongBaoController.getAllThongBao);
router.post('/', authorizeRoles('Admin', 'DaoTao', 'KeToan', 'GiangVien'), thongBaoController.createThongBao);

module.exports = router;