exports.ok = (res, message = 'Thành công', data = undefined, status = 200) => {
  const payload = { success: true, message };
  if (data !== undefined) {
    payload.data = data;
  }
  return res.status(status).json(payload);
};

exports.fail = (res, message = 'Có lỗi xảy ra', status = 400, data = undefined) => {
  const payload = { success: false, message };
  if (data !== undefined) {
    payload.data = data;
  }
  return res.status(status).json(payload);
};

class AppError extends Error {
  constructor(message, status = 400, data = undefined) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

exports.AppError = AppError;
