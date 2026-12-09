const router = require('express').Router();
const studentController = require('../controllers/student.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('HOC_VIEN'));

// UC31: Thông tin học tập cá nhân
router.get('/overview', studentController.getOverview);

// UC32: Đánh giá chất lượng giảng dạy
router.get('/evaluations', studentController.listEvaluations);
router.post('/evaluations', studentController.submitEvaluation);

// UC33: Nộp đơn thôi học
router.get('/dropout-requests', studentController.listDropoutRequests);
router.post('/dropout-requests', studentController.submitDropoutRequest);

module.exports = router;
