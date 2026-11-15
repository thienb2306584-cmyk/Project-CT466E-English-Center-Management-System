const express = require('express');
const router = express.Router();
const lichPhatSinhController = require('../controllers/lichPhatSinh.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'GiangVien', 'HocVien'), lichPhatSinhController.getAllDonXinNghi);
router.post('/rest', authorizeRoles('Admin', 'DaoTao', 'HocVien'), lichPhatSinhController.createDonXinNghi);
router.put('/rest/:id/approve', authorizeRoles('Admin', 'DaoTao'), lichPhatSinhController.duyetDonVaXepHocBu);
router.post('/substitutes', authorizeRoles('Admin', 'DaoTao'), lichPhatSinhController.phanCongDayThay);

module.exports = router;