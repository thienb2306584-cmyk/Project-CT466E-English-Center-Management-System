const router = require('express').Router();
const financeController = require('../controllers/finance.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('KE_TOAN'));

// UC25: Thu học phí
router.get('/pending-tuitions', financeController.listPendingTuitions);
router.post('/collect', financeController.collectTuition);

// UC26: Hoàn học phí & Bút toán điều chỉnh
router.get('/refund-eligible', financeController.listRefundEligible);
router.get('/refund-preview/:maDangKy', financeController.previewRefund);
router.post('/refund', financeController.processRefund);
router.post('/adjust', financeController.createAdjustment);
router.get('/transactions', financeController.listTransactions);

// UC27: Thống kê doanh thu & Xuất Excel
router.get('/revenue', financeController.getRevenueReport);
router.get('/revenue/export', financeController.exportRevenueExcel);

module.exports = router;
