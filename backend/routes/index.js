const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/public', require('./public.routes'));
router.use('/hr', require('./hr.routes'));
router.use('/training', require('./training.routes'));
router.use('/finance', require('./finance.routes'));
router.use('/instructor', require('./instructor.routes'));
router.use('/student', require('./student.routes'));

module.exports = router;
