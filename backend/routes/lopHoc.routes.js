const express = require('express');
const router = express.Router();
const lopHocController = require('../controllers/lopHoc.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan'), lopHocController.getAllLopHoc);
router.get('/:id', authorizeRoles('Admin', 'DaoTao', 'GiangVien'), lopHocController.getLopHocById);
router.post('/', authorizeRoles('Admin', 'DaoTao'), lopHocController.createLopHoc);
router.put('/:id', authorizeRoles('Admin', 'DaoTao'), lopHocController.updateLopHoc);

module.exports = router;