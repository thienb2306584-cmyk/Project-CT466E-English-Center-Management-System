const router = require('express').Router();
const studentController = require('../controllers/student.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('HOC_VIEN'));


router.get('/overview', studentController.getOverview);


router.get('/evaluations', studentController.listEvaluations);
router.post('/evaluations', studentController.submitEvaluation);


router.get('/dropout-requests', studentController.listDropoutRequests);
router.post('/dropout-requests', studentController.submitDropoutRequest);

module.exports = router;
