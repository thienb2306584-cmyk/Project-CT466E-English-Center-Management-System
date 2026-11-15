const express = require('express');
const router = express.Router();
const bienDongHocTapController = require('../controllers/bienDongHocTap.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/save-list', authorizeRoles('Admin', 'DaoTao'), bienDongHocTapController.getAllBaoLuu);
router.get('/change-list', authorizeRoles('Admin', 'DaoTao'), bienDongHocTapController.getAllChuyenLop);
router.post('/save', authorizeRoles('Admin', 'DaoTao'), bienDongHocTapController.createBaoLuu);
router.post('/change', authorizeRoles('Admin', 'DaoTao'), bienDongHocTapController.createChuyenLop);


module.exports = router;