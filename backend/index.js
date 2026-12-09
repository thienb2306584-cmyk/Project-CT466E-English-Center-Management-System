const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const db = require('./config/db');
const apiRoutes = require('./routes/index');
const errorHandler = require('./middlewares/errorHandler');
const { ok, fail } = require('./utils/response');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  handler: (_req, res) => fail(res, 'Gửi quá nhiều yêu cầu. Vui lòng thử lại sau.', 429),
});
app.use('/api', globalLimiter);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

db.query('SELECT NOW()')
  .then((res) => console.log('Kết nối PostgreSQL thành công lúc:', res.rows[0].now))
  .catch((err) => console.error('Lỗi kết nối PostgreSQL:', err.message));

app.get('/', (_req, res) => ok(res, 'ECMS Backend API đang hoạt động!'));
app.use('/api', apiRoutes);

app.use((req, res) => fail(res, `Không tìm thấy đường dẫn: ${req.originalUrl}`, 404));
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
  });
}

module.exports = app;
