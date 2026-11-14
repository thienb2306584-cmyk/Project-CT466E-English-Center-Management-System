const express = require('express');
const router = express.Router();
const nhanVienController = require('../controllers/nhanVien.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'NhanSu', 'DaoTao'), nhanVienController.getAllNhanVien);
router.post('/', authorizeRoles('Admin', 'NhanSu'), nhanVienController.createNhanVien);
router.put('/:id', authorizeRoles('Admin', 'NhanSu'),nhanVienController.updateNhanVien);

module.exports = router;