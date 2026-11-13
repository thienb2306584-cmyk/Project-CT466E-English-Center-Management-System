const jwt = require('jsonwebtoken');
const { fail } = require('../utils/response');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return fail(res, 'Vui lòng đăng nhập để thực hiện chức năng này.', 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return fail(res, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 403);
  }
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.vai_tro)) {
      return fail(res, 'Bạn không có quyền truy cập chức năng này.', 403);
    }
    next();
  };
};

module.exports = {
  verifyToken,
  authorizeRoles,
};