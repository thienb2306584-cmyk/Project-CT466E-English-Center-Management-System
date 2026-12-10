const router = require('express').Router();
const hrController = require('../controllers/hr.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('NHAN_SU'));

router.get('/staff', hrController.listStaff);
router.get('/staff-without-account', hrController.listStaffWithoutAccount);
router.post('/staff', hrController.createStaff);
router.put('/staff/:maNhanSu', hrController.updateStaff);
router.delete('/staff/:maNhanSu', hrController.deleteStaff);

router.get('/accounts', hrController.listAccounts);
router.post('/accounts', hrController.createAccount);
router.patch('/accounts/:maTaiKhoan/status', hrController.toggleAccountStatus);

router.get('/configs', hrController.listConfigs);
router.put('/configs/:maCauHinh', hrController.updateConfig);

router.get('/audit-logs', hrController.listAuditLogs);

router.get('/instructor-evaluations', hrController.getEvaluations);
router.post('/instructor-evaluations/run', hrController.runKMeans);

module.exports = router;
