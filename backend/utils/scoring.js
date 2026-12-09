const { AppError } = require('./response');

function parseOptionalScore(val, label) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0 || num > 990) {
    throw new AppError(`Điểm ${label} không hợp lệ (phải từ 0 đến 990)`, 400);
  }
  return Math.round(num * 100) / 100;
}

/**
 * Chuẩn hóa điểm 2 kỹ năng (Nghe, Đọc) hoặc 4 kỹ năng (Nghe, Nói, Đọc, Viết).
 */
function normalizeSkillScores(payload) {
  const diemNghe = parseOptionalScore(payload.DiemNghe ?? payload.diemNghe, 'Nghe');
  const diemNoi = parseOptionalScore(payload.DiemNoi ?? payload.diemNoi, 'Nói');
  const diemDoc = parseOptionalScore(payload.DiemDoc ?? payload.diemDoc, 'Đọc');
  const diemViet = parseOptionalScore(payload.DiemViet ?? payload.diemViet, 'Viết');

  if (diemNghe === null || diemDoc === null) {
    throw new AppError('Vui lòng nhập đầy đủ điểm kỹ năng Nghe và Đọc', 400);
  }

  // Kiểm tra chế độ 4 kỹ năng vs 2 kỹ năng
  const isFourSkills = diemNoi !== null || diemViet !== null;
  if (isFourSkills && (diemNoi === null || diemViet === null)) {
    throw new AppError('Khi chọn chế độ 4 kỹ năng, vui lòng nhập đầy đủ cả Nói và Viết', 400);
  }

  return {
    DiemNghe: diemNghe,
    DiemNoi: isFourSkills ? diemNoi : null,
    DiemDoc: diemDoc,
    DiemViet: isFourSkills ? diemViet : null,
  };
}

/**
 * Tính điểm xét đầu vào theo quy ước:
 * - Nếu tất cả kỹ năng khác NULL <= 10 (thang 9.0 hoặc 10): Trung bình cộng.
 * - Nếu có kỹ năng > 10 (thang TOEIC 990): Tổng điểm các kỹ năng khác NULL.
 */
function calculateEntryScore(scores) {
  const valid = [scores.DiemNghe, scores.DiemNoi, scores.DiemDoc, scores.DiemViet]
    .filter((s) => s !== null && s !== undefined)
    .map(Number);

  if (valid.length === 0) return 0;

  const isToeicScale = valid.some((s) => s > 10);
  if (isToeicScale) {
    const sum = valid.reduce((acc, v) => acc + v, 0);
    return Math.round(sum * 100) / 100;
  }

  const avg = valid.reduce((acc, v) => acc + v, 0) / valid.length;
  return Math.round(avg * 100) / 100;
}

/**
 * Gợi ý khóa học bắt đầu dựa trên điểm xét đầu vào và danh sách khóa học trong lộ trình.
 * Chọn khóa có DiemDauVaoToiThieu <= điểm xét và ThuTu lớn nhất; nếu không đạt khóa nào thì chọn ThuTu = 1.
 */
function suggestStartingCourse(courses, entryScore) {
  if (!courses || courses.length === 0) return null;
  const sorted = [...courses].sort((a, b) => Number(a.thutu) - Number(b.thutu));
  const qualified = sorted.filter((c) => Number(c.diemdauvaotoithieu) <= entryScore);
  if (qualified.length > 0) {
    return qualified[qualified.length - 1];
  }
  return sorted.find((c) => Number(c.thutu) === 1) || sorted[0];
}

module.exports = {
  normalizeSkillScores,
  calculateEntryScore,
  suggestStartingCourse,
};
