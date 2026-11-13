const {fail} = require('../utils/response');

const errorHandler = (err, req, res, next) => {
    console.log('Lỗi hệ thống: ', err);

    if(err.code){
        switch (err.code) {
        case '23505':
            return fail(res, 'Dữ liệu đã tồn tại trong hệ thống', 409);
        case '23503':
            return fail(res, 'Dữ liệu tham chiếu không tồn tại hoặc đang được ràng buộc ở mục khác.', 400);
        case '23514':
            return fail(res, 'Dữ liệu nhập vào không thỏa mãn ràng buộc của hệ thống.', 400);
        case '22P02':
            return fail(res, 'Định dạng kiểu dữ liệu tham số không hợp lệ.', 400);
        }
    }

    const status = err.statusCode || 500;
    const msg = err.message || 'Lỗi hệ thống nội bộ';
    return fail(res, msg, status);
}

module.exports = errorHandler;