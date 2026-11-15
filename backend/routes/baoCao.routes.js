const express = require('express');
const router = express.Router();
const baoCaoController = require('../controllers/baoCao.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan'), baoCaoController.getDashboardTongQuan);
router.get('/revenue', authorizeRoles('Admin', 'KeToan'), baoCaoController.getDoanhThuTheoThang);


module.exports = router;