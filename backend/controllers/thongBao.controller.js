const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllThongBao = async (req, res, next) => {
  try {
    const { doi_tuong_nhan, lop_hoc_id } = req.query;
    const values = [];
    const conditions = [`nk.hanh_dong = 'THONG_BAO'`];

    if (doi_tuong_nhan && String(doi_tuong_nhan).trim() !== '') {
      values.push(String(doi_tuong_nhan).trim());
      conditions.push(`nk.bang_tac_dong = $${values.length}`);
    }
    if (lop_hoc_id && String(lop_hoc_id).trim() !== '' && Number.isInteger(Number(lop_hoc_id))) {
      values.push(Number(lop_hoc_id));
      conditions.push(`nk.ban_ghi_id = $${values.length}`);
    }

    const result = await pool.query(
      `SELECT 
         nk.id,
         nk.bang_tac_dong AS doi_tuong_nhan,
         nk.ban_ghi_id AS lop_hoc_id,
         nk.ly_do AS noi_dung,
         nk.thoi_gian AS ngay_tao,
         nd.ho_ten AS ten_nguoi_gui,
         lh.ten_lop
       FROM nhat_ky_thao_tac nk
       LEFT JOIN tai_khoan tk ON nk.tai_khoan_id = tk.id
       LEFT JOIN nguoi_dung nd ON nd.tai_khoan_id = tk.id
       LEFT JOIN lop_hoc lh ON nk.ban_ghi_id = lh.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY nk.thoi_gian DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách thông báo thành công.');
  } catch (error) {
    next(error);
  }
};

const createThongBao = async (req, res, next) => {
  try {
    const { tieu_de, noi_dung, doi_tuong_nhan, lop_hoc_id } = req.body;

    if (!tieu_de || String(tieu_de).trim() === '' || !noi_dung || String(noi_dung).trim() === '') {
      return fail(res, 'Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.', 400);
    }

    const doiTuong = doi_tuong_nhan && String(doi_tuong_nhan).trim() !== ''
      ? String(doi_tuong_nhan).trim()
      : 'Tất cả';
    const lopHocId = lop_hoc_id && Number.isInteger(Number(lop_hoc_id)) ? Number(lop_hoc_id) : null;
    const noiDungGop = `[${String(tieu_de).trim()}] ${String(noi_dung).trim()}`;

    const result = await pool.query(
      `INSERT INTO nhat_ky_thao_tac (tai_khoan_id, hanh_dong, bang_tac_dong, ban_ghi_id, ly_do)
       VALUES ($1, 'THONG_BAO', $2, $3, $4)
       RETURNING id, bang_tac_dong AS doi_tuong_nhan, ban_ghi_id AS lop_hoc_id, ly_do AS noi_dung, thoi_gian AS ngay_tao`,
      [req.user?.id || null, doiTuong, lopHocId, noiDungGop]
    );

    return ok(res, result.rows[0], 'Gửi thông báo thành công.', 201);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllThongBao,
  createThongBao,
};