const crypto = require('crypto');

const ALPHANUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Sinh mã khóa chính theo định dạng [TIỀN_TỐ]_[YYYYMMDD]_[4_KÝ_TỰ_NGẪU_NHIÊN]
 * @param {string} prefix
 * @returns {string}
 */
function generateId(prefix) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}${m}${d}`;

  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += ALPHANUM[crypto.randomInt(0, ALPHANUM.length)];
  }
  return `${prefix}_${dateStr}_${rand}`;
}

module.exports = {
  generateId,
  PREFIXES: {
    TAI_KHOAN: 'TK',
    NHAN_SU: 'NS',
    HOC_VIEN: 'HV',
    GIU_CHO: 'GC',
    LOP_HOC: 'LOP',
    LICH_HOC: 'LH',
    KIEM_TRA_DAU_VAO: 'KTDV',
    DANG_KY: 'DK',
    GHI_DANH: 'GD',
    DANH_GIA: 'DG',
    DON_THOI_HOC: 'DON',
    GIAO_DICH: 'TX',
    BIEN_LAI: 'BL',
    LO_TRINH: 'LT',
    KHOA_HOC: 'KH',
    PHONG_HOC: 'PH',
  },
};
