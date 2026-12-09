const router = require('express').Router();
const instructorController = require('../controllers/instructor.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('GIANG_VIEN'));

// UC28: Lớp phụ trách & lịch dạy
router.get('/classes', instructorController.listClasses);
router.get('/classes/:maLop', instructorController.getClassDetail);

// UC29: Điểm danh buổi học
router.get('/schedules/:maLichHoc/attendance', instructorController.getSessionAttendance);
router.post('/schedules/:maLichHoc/attendance', instructorController.saveSessionAttendance);

// UC30: Đánh giá kỹ năng cuối khóa
router.get('/classes/:maLop/grades', instructorController.getClassGrades);
router.post('/classes/:maLop/grades', instructorController.saveClassGrades);

module.exports = router;
