const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllKetQuaHocTap = async (req, res, next) => {
  try {
    const { keyword, lop_hoc_id, hoc_vien_id } = req.query;
    const values = [];
    const conditions = [];

    if (keyword && String(keyword).trim() !== '') {
      values.push(`%${String(keyword).trim()}%`);
      conditions.push(`(nd.ho_ten ILIKE $${values.length} OR hv.id ILIKE $${values.length})`);
    }
    if (lop_hoc_id && String(lop_hoc_id).trim() !== '') {
      values.push(String(lop_hoc_id).trim());
      conditions.push(`gd.lop_hoc_id = $${values.length}`);
    }
    if (hoc_vien_id && String(hoc_vien_id).trim() !== '') {
      values.push(String(hoc_vien_id).trim());
      conditions.push(`dk.hoc_vien_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT kq.*, lh.ten_lop, hv.id AS ma_hoc_vien, nd.ho_ten AS ten_hoc_vien
       FROM ket_qua_hoc_tap kq
       JOIN ghi_danh gd ON kq.ghi_danh_id = gd.id
       JOIN lop_hoc lh ON gd.lop_hoc_id = lh.id
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY kq.id DESC`,
      values
    );
    return ok(res, result.rows, 'Lấy tất cả kết quả học tập thành công');
  } catch (error) {
    next(error);
  }
};

const upsertKetQuaHocTap = async (req, res, next) => {
  try {
    const {
      ghi_danh_id,
      diem_nghe,
      diem_noi,
      diem_doc,
      diem_viet,
      uoc_luong_ket_qua_thi,
      nhan_xet,
    } = req.body;

    const gdId = ghi_danh_id ? String(ghi_danh_id).trim() : '';
    if (!gdId) {
      return fail(res, 'Vui lòng truyền ghi_danh_id của học viên.', 400);
    }

    const result = await pool.query(
      `INSERT INTO ket_qua_hoc_tap (
        ghi_danh_id, diem_nghe, diem_noi, diem_doc, diem_viet, uoc_luong_ket_qua_thi, nhan_xet
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (ghi_danh_id)
      DO UPDATE SET
        diem_nghe = COALESCE(EXCLUDED.diem_nghe, ket_qua_hoc_tap.diem_nghe),
        diem_noi = COALESCE(EXCLUDED.diem_noi, ket_qua_hoc_tap.diem_noi),
        diem_doc = COALESCE(EXCLUDED.diem_doc, ket_qua_hoc_tap.diem_doc),
        diem_viet = COALESCE(EXCLUDED.diem_viet, ket_qua_hoc_tap.diem_viet),
        uoc_luong_ket_qua_thi = COALESCE(EXCLUDED.uoc_luong_ket_qua_thi, ket_qua_hoc_tap.uoc_luong_ket_qua_thi),
        nhan_xet = COALESCE(EXCLUDED.nhan_xet, ket_qua_hoc_tap.nhan_xet),
        ngay_nhap = CURRENT_DATE
      RETURNING *`,
      [
        gdId,
        diem_nghe !== undefined && diem_nghe !== '' ? Number(diem_nghe) : null,
        diem_noi !== undefined && diem_noi !== '' ? Number(diem_noi) : null,
        diem_doc !== undefined && diem_doc !== '' ? Number(diem_doc) : null,
        diem_viet !== undefined && diem_viet !== '' ? Number(diem_viet) : null,
        uoc_luong_ket_qua_thi !== undefined && uoc_luong_ket_qua_thi !== ''
          ? Number(uoc_luong_ket_qua_thi)
          : null,
        nhan_xet?.trim() || null,
      ]
    );

    return ok(res, result.rows[0], 'Lưu kết quả học tập thành công.');
  } catch (error) {
    if (error.code === '23503') {
      return fail(res, 'Mã ghi danh không tồn tại.', 400);
    }
    next(error);
  }
};

const createDanhGia = async (req, res, next) => {
  try {
    const {
      ghi_danh_id,
      diem_giang_vien,
      diem_khoa_hoc,
      diem_co_so_vat_chat,
      diem_tiep_thu,
      y_kien_khac,
    } = req.body;

    const gdId = ghi_danh_id ? String(ghi_danh_id).trim() : '';
    if (!gdId) {
      return fail(res, 'Thiếu thông tin ghi_danh_id.', 400);
    }

    const scores = [diem_giang_vien, diem_khoa_hoc, diem_co_so_vat_chat, diem_tiep_thu].map(Number);
    const isValidScores = scores.every((s) => Number.isInteger(s) && s >= 1 && s <= 5);

    if (!isValidScores) {
      return fail(res, 'Tất cả tiêu chí đánh giá phải là số nguyên từ 1 đến 5.', 400);
    }

    const result = await pool.query(
      `INSERT INTO danh_gia (
        ghi_danh_id, diem_giang_vien, diem_khoa_hoc, diem_co_so_vat_chat, diem_tiep_thu, y_kien_khac
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        gdId,
        scores[0],
        scores[1],
        scores[2],
        scores[3],
        y_kien_khac?.trim() || null,
      ]
    );

    return ok(res, result.rows[0], 'Gửi đánh giá khóa học thành công.', 201);
  } catch (error) {
    if (error.code === '23503') {
      return fail(res, 'Mã ghi danh không tồn tại.', 400);
    }
    if (error.code === '23505') {
      return fail(res, 'Bạn đã gửi đánh giá cho lớp học này rồi.', 409);
    }
    next(error);
  }
};

module.exports = { getAllKetQuaHocTap, upsertKetQuaHocTap, createDanhGia };