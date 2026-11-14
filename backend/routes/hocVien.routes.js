const express = require('express');
const router = express.Router();
const hocVienController = require('../controllers/hocVien.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'KeToan', 'DaoTao', 'GiangVien'), hocVienController.getAllHocVien);
router.post('/', authorizeRoles('Admin', 'DaoTao'), hocVienController.createHocVien);
router.put('/:id', authorizeRoles('Admin', 'DaoTao'), hocVienController.updateHocVien);

module.exports = router;