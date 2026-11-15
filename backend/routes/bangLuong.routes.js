const express = require('express');
const router = express.Router();
const bangLuongController = require('../controllers/bangLuong.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'KeToan'), bangLuongController.getAllBangLuong);
router.post('/calculate', authorizeRoles('Admin', 'KeToan'), bangLuongController.tinhLuongThang);
router.post('/:id/pay', authorizeRoles('Admin', 'KeToan'), bangLuongController.xacNhanChiTraLuong);

module.exports = router;