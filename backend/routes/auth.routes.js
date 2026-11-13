const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const {verifyToken} = require('../middlewares/auth');


// router.PHƯƠNG_THỨC(đường_dẫn_con, [trạm_kiểm_soát_1, trạm_kiểm_soát_2...], hàm_xử_lý_chính);
router.post('/login',authController.login);
router.get('/me',verifyToken,authController.getMe);

module.exports = router;