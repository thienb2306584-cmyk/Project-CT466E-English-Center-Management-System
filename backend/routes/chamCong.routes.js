const express = require('express');
const router = express.Router();
const chamCongController = require('../controllers/chamCong.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao', 'KeToan'), chamCongController.getAllChamCong);
router.post('/mark-done', authorizeRoles('Admin', 'DaoTao', 'KeToan'), chamCongController.createChamCong);

module.exports = router;