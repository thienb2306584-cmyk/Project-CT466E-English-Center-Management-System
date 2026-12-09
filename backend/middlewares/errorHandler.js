const { fail } = require('../utils/response');

function errorHandler(err, req, res, _next) {
  if (err && err.status) {
    return fail(res, err.message, err.status, err.data);
  }

  // Xử lý lỗi ràng buộc PostgreSQL
  if (err && err.code) {
    switch (err.code) {
      case '23505':
        return fail(res, 'Dữ liệu bị trùng lặp với bản ghi đã tồn tại trong hệ thống', 409);
      case '23503':
        return fail(res, 'Dữ liệu đang được liên kết hoặc tham chiếu không hợp lệ', 400);
      case '23514':
        return fail(res, 'Dữ liệu vi phạm điều kiện kiểm tra hợp lệ', 400);
      case '22P02':
        return fail(res, 'Định dạng dữ liệu đầu vào không hợp lệ', 400);
      default:
        break;
    }
  }

  console.error('Lỗi hệ thống:', err);
  return fail(res, err?.message || 'Lỗi máy chủ nội bộ', 500);
}

module.exports = errorHandler;
