const express = require('express');
const app = express();

// Việc 1: chạy trước MỌI yêu cầu (đây chính là "middleware")
app.use((req, res, next) => {
  console.log('1. Chốt kiểm tra nhận yêu cầu:', req.method, req.url);
  next();   // "cho đi tiếp". Xóa dòng này thử xem, trình duyệt sẽ đứng chờ mãi
});

// Việc 2: chạy khi địa chỉ là /xin-chao (đây chính là "route" + "controller")
app.get('/xin-chao', (req, res) => {
  console.log('2. Hàm xử lý chạy');
  res.json({ msg: 'Xin chào' });
});

app.listen(4000, () => console.log('Đang chạy ở cổng 4000'));