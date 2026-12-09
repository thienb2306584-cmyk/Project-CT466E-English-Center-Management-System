const router = require('express').Router();
const hrController = require('../controllers/hr.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('NHAN_SU'));

// UC07: Hồ sơ nhân sự
router.get('/staff', hrController.listStaff);
router.get('/staff-without-account', hrController.listStaffWithoutAccount);
router.post('/staff', hrController.createStaff);
router.put('/staff/:maNhanSu', hrController.updateStaff);
router.delete('/staff/:maNhanSu', hrController.deleteStaff);

// UC08: Tài khoản
router.get('/accounts', hrController.listAccounts);
router.post('/accounts', hrController.createAccount);
router.patch('/accounts/:maTaiKhoan/status', hrController.toggleAccountStatus);

// UC09: Cấu hình hệ thống
router.get('/configs', hrController.listConfigs);
router.put('/configs/:maCauHinh', hrController.updateConfig);

// UC10: Nhật ký hệ thống
router.get('/audit-logs', hrController.listAuditLogs);

// UC11: Đánh giá và phân nhóm giảng viên K-means
router.get('/instructor-evaluations', hrController.getEvaluations);
router.post('/instructor-evaluations/run', hrController.runKMeans);

module.exports = router;
