const router = require('express').Router();
const publicController = require('../controllers/public.controller');

router.get('/roadmaps', publicController.getRoadmaps);
router.get('/courses/:maKhoaHoc', publicController.getCourseDetail);
router.post('/reservations', publicController.createReservation);

module.exports = router;
