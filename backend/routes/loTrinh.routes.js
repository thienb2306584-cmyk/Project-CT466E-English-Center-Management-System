const express = require('express');
const router = express.Router();
const loTrinhController = require('../controllers/loTrinh.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', authorizeRoles('Admin', 'DaoTao'), loTrinhController.getAllLoTrinh);
router.post('/', authorizeRoles('Admin', 'DaoTao'), loTrinhController.createLoTrinh);
router.put('/:id', authorizeRoles('Admin', 'DaoTao'), loTrinhController.updateLoTrinh);

module.exports = router;