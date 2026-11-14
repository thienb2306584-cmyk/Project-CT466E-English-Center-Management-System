const express = require('express');
const router = express.Router();
const khoaHocController = require('../controllers/khoaHoc.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao'), khoaHocController.getAllKhoaHoc);
router.post('/', authorizeRoles('Admin', 'DaoTao'), khoaHocController.createKhoaHoc);
router.put('/:id', authorizeRoles('Admin', 'DaoTao'), khoaHocController.updateKhoaHoc);

module.exports = router;