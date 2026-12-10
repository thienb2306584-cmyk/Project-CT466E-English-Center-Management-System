const router = require('express').Router();
const instructorController = require('../controllers/instructor.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('GIANG_VIEN'));

router.get('/classes', instructorController.listClasses);
router.get('/classes/:maLop', instructorController.getClassDetail);

router.get('/schedules/:maLichHoc/attendance', instructorController.getSessionAttendance);
router.post('/schedules/:maLichHoc/attendance', instructorController.saveSessionAttendance);

router.get('/classes/:maLop/grades', instructorController.getClassGrades);
router.post('/classes/:maLop/grades', instructorController.saveClassGrades);

module.exports = router;
