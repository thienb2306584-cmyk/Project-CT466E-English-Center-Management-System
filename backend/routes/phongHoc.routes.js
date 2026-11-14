const express = require('express');
const router = express.Router();
const phongHocController = require('../controllers/phongHoc.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), phongHocController.getAllPhongHoc);
router.post('/', authorizeRoles('Admin', 'DaoTao'), phongHocController.createPhongHoc);
router.put('/:id', authorizeRoles('Admin', 'DaoTao'), phongHocController.updatePhongHoc);

module.exports = router;