const express = require('express');
const router = express.Router();
const ketQuaController = require('../controllers/ketQua.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'GiangVien', 'DaoTao', 'HocVien'), ketQuaController.getAllKetQuaHocTap);
router.post('/evaluations', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), ketQuaController.createDanhGia);
router.put('/', authorizeRoles('Admin', 'GiangVien', 'DaoTao'), ketQuaController.upsertKetQuaHocTap);

module.exports = router;