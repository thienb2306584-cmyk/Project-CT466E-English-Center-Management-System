const router = require('express').Router();
const trainingController = require('../controllers/training.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('DAO_TAO'));

router.get('/instructors', trainingController.listInstructors);

router.get('/roadmaps', trainingController.listRoadmaps);
router.post('/roadmaps', trainingController.createRoadmap);
router.put('/roadmaps/:maLoTrinh', trainingController.updateRoadmap);
router.delete('/roadmaps/:maLoTrinh', trainingController.deleteRoadmap);

router.get('/courses', trainingController.listCourses);
router.post('/courses', trainingController.createCourse);
router.put('/courses/:maKhoaHoc', trainingController.updateCourse);
router.delete('/courses/:maKhoaHoc', trainingController.deleteCourse);

router.get('/rooms', trainingController.listRooms);
router.post('/rooms', trainingController.createRoom);
router.put('/rooms/:maPhong', trainingController.updateRoom);
router.delete('/rooms/:maPhong', trainingController.deleteRoom);

router.get('/classes', trainingController.listClasses);
router.post('/classes', trainingController.createClass);
router.put('/classes/:maLop', trainingController.updateClass);
router.delete('/classes/:maLop', trainingController.deleteClass);

router.get('/classes/:maLop/schedules', trainingController.listClassSchedules);
router.put('/schedules/:maLichHoc/leave', trainingController.markSessionLeave);
router.put('/schedules/:maLichHoc/makeup', trainingController.scheduleMakeupSession);
router.put('/schedules/:maLichHoc/substitute', trainingController.assignSubstitute);

router.get('/reservations', trainingController.listReservations);
router.post('/reservations/:maGiuCho/receive', trainingController.receiveReservation);

router.get('/students', trainingController.listStudents);
router.post('/students', trainingController.createStudent);
router.put('/students/:maHocVien', trainingController.updateStudent);
router.delete('/students/:maHocVien', trainingController.deleteStudent);

router.get('/placement-tests', trainingController.listPlacementTests);
router.post('/placement-tests/suggest', trainingController.suggestCourses);
router.post('/placement-tests', trainingController.createPlacementTest);

router.get('/enrollments', trainingController.listEnrollments);
router.get('/enrollments/preview', trainingController.previewEnrollment);
router.post('/enrollments', trainingController.createEnrollment);
router.get('/enrollments/:maDangKy/placement-info', trainingController.getPlacementInfo);
router.post('/class-placements', trainingController.placeStudentInClass);
router.put('/enrollments/:maDangKy/final-result', trainingController.recordFinalResult);

router.get('/dropout-requests', trainingController.listDropoutRequests);
router.put('/dropout-requests/:maDon', trainingController.processDropoutRequest);

router.get('/statistics', trainingController.getStatistics);

module.exports = router;
