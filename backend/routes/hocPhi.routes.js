const express = require('express');
const router = express.Router();
const hocPhiController = require('../controllers/hocPhi.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'KeToan', 'DaoTao'), hocPhiController.getAllGiaoDichHocPhi);
router.get('/debt/:dangKyId', authorizeRoles('Admin', 'KeToan', 'DaoTao'), hocPhiController.getCongNoByDangKyId);
router.post('/', authorizeRoles('Admin', 'KeToan'), hocPhiController.createGiaoDichHocPhi);

module.exports = router;