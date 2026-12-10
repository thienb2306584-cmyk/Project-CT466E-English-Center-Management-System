const router = require('express').Router();
const financeController = require('../controllers/finance.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('KE_TOAN'));


router.get('/pending-tuitions', financeController.listPendingTuitions);
router.post('/collect', financeController.collectTuition);


router.get('/refund-eligible', financeController.listRefundEligible);
router.get('/refund-preview/:maDangKy', financeController.previewRefund);
router.post('/refund', financeController.processRefund);
router.post('/adjust', financeController.createAdjustment);
router.get('/transactions', financeController.listTransactions);


router.get('/revenue', financeController.getRevenueReport);
router.get('/revenue/export', financeController.exportRevenueExcel);

module.exports = router;
