const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllGiaoDichHocPhi = async (req, res, next) => {
  try {
    const { keyword, dang_ky_lo_trinh_id, loai_giao_dich } = req.query;
    const values = [];
    const conditions = [];

    if (keyword && keyword.trim() !== '') {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`(gd.id ILIKE $${values.length} OR 
        OR hv.id ILIKE $${values.length})`);
      }
      // OR nd_hv.ho_ten ILIKE $${values.length} 
    if (dang_ky_lo_trinh_id && String(dang_ky_lo_trinh_id).trim() !== '') {
      values.push(String(dang_ky_lo_trinh_id).trim());
      conditions.push(`gd.dang_ky_lo_trinh_id = $${values.length}`);
    }
    if (loai_giao_dich && String(loai_giao_dich).trim() !== '') {
      values.push(String(loai_giao_dich).trim());
      conditions.push(`gd.loai_giao_dich = $${values.length}`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         gd.*,
         dk.tong_hoc_phi,
         hv.id AS ma_hoc_vien,
         nd_hv.ho_ten AS ten_hoc_vien,
         nd_nv.ho_ten AS ten_nhan_vien_thu
       FROM giao_dich_hoc_phi gd
       JOIN dang_ky_lo_trinh dk ON gd.dang_ky_lo_trinh_id = dk.id
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd_hv ON hv.nguoi_dung_id = nd_hv.id
       JOIN nhan_vien nv ON gd.nhan_vien_id = nv.id 
       JOIN nguoi_dung nd_nv ON nv.nguoi_dung_id = nd_nv.id
       ${whereClause}
       ORDER BY gd.ngay_giao_dich DESC, gd.id DESC`,
      values
    );
    return ok(res, result.rows, 'Lấy danh sách giao dịch thành công');
  } catch (error) {
    next(error);
  }
};

const getCongNoByDangKyId = async (req, res, next) => {
  try {
    const dangKyId = req.params.dangKyId?.trim();
    if (!dangKyId) {
      return fail(res, 'ID đăng ký lộ trình không hợp lệ.', 400);
    }

    const dkRes = await pool.query(
      `SELECT dk.id, dk.tong_hoc_phi, dk.ngay_xac_nhan_dong_du, dk.trang_thai,
              hv.id AS ma_hoc_vien, nd.ho_ten AS ten_hoc_vien
       FROM dang_ky_lo_trinh dk
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       WHERE dk.id = $1`,
      [dangKyId]
    );

    if (dkRes.rows.length === 0) {
      return fail(res, 'Không tìm thấy hồ sơ đăng ký lộ trình.', 404);
    }

    const gdRes = await pool.query(
      `SELECT * FROM giao_dich_hoc_phi
       WHERE dang_ky_lo_trinh_id = $1
       ORDER BY ngay_giao_dich ASC, id ASC`,
      [dangKyId]
    );

    const daThanhToan = Boolean(dkRes.rows[0].ngay_xac_nhan_dong_du);

    return ok(
      res,
      {
        ...dkRes.rows[0],
        da_thanh_toan: daThanhToan,
        lich_su_giao_dich: gdRes.rows,
      },
      'Lấy thông tin học phí thành công.'
    );
  } catch (error) {
    next(error);
  }
};

const createGiaoDichHocPhi = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      dang_ky_lo_trinh_id,
      nhan_vien_id,
      giao_dich_goc_id,
      loai_giao_dich,
      so_tien,
      // so_bien_lai,
      ghi_chu,
    } = req.body;

    const dkId = dang_ky_lo_trinh_id ? String(dang_ky_lo_trinh_id).trim() : '';
    const nvId = nhan_vien_id ? String(nhan_vien_id).trim() : '';
    const gdGocId = giao_dich_goc_id && String(giao_dich_goc_id).trim() !== '' ? String(giao_dich_goc_id).trim() : null;

    if (!dkId || !nvId) {
      return fail(res, 'Vui lòng chọn hồ sơ đăng ký lộ trình và nhân viên thực hiện.', 400);
    }

    const loaiGD = loai_giao_dich ? loai_giao_dich.trim() : 'Thu học phí';

    await client.query('BEGIN');

    const dkRes = await client.query(
      `SELECT dk.id, dk.tong_hoc_phi, dk.ngay_xac_nhan_dong_du,
              nd.id AS nguoi_dung_id, nd.tai_khoan_id, nd.so_dien_thoai,
              hv.id AS ma_hoc_vien
       FROM dang_ky_lo_trinh dk
       JOIN hoc_vien hv ON dk.hoc_vien_id = hv.id
       JOIN nguoi_dung nd ON hv.nguoi_dung_id = nd.id
       WHERE dk.id = $1`,
      [dkId]
    );

    if (dkRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return fail(res, 'Không tìm thấy hồ sơ đăng ký lộ trình.', 404);
    }

    const info = dkRes.rows[0];
    let finalSoTien = 0;
    let taiKhoanMoiCap = null;

    if (loaiGD === 'Thu học phí') {
      if (info.ngay_xac_nhan_dong_du) {
        await client.query('ROLLBACK');
        return fail(res, 'Hồ sơ đăng ký này đã đóng đủ học phí rồi.', 400);
      }

      const tongHocPhi = Number(info.tong_hoc_phi);
      finalSoTien = so_tien !== undefined && so_tien !== '' ? Number(so_tien) : tongHocPhi;

      if (finalSoTien !== tongHocPhi) {
        await client.query('ROLLBACK');
        return fail(
          res,
          `Học phí thu trọn gói 1 lần, số tiền phải bằng đúng ${tongHocPhi.toLocaleString('vi-VN')} VNĐ.`,
          400
        );
      }
    } else if (loaiGD === 'Hoàn học phí') {
      if (!so_tien || Number(so_tien) <= 0) {
        await client.query('ROLLBACK');
        return fail(res, 'Vui lòng nhập số tiền hoàn học phí lớn hơn 0.', 400);
      }
      finalSoTien = Number(so_tien);
    } else {
      await client.query('ROLLBACK');
      return fail(res, 'Loại giao dịch không hợp lệ (chỉ nhận "Thu học phí" hoặc "Hoàn học phí").', 400);
    }

    // 1. Lưu phiếu giao dịch
    const gdRes = await client.query(
      `INSERT INTO giao_dich_hoc_phi (
        dang_ky_lo_trinh_id, nhan_vien_id, giao_dich_goc_id,
        loai_giao_dich, so_tien, ghi_chu
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        dkId,
        nvId,
        gdGocId,
        loaiGD,
        finalSoTien,
        // so_bien_lai?.trim() || null,
        ghi_chu?.trim() || null,
      ]
    );

    if (loaiGD === 'Thu học phí') {
      await client.query(
        `UPDATE dang_ky_lo_trinh
         SET nguoi_xac_nhan_id = $1,
             ngay_xac_nhan_dong_du = CURRENT_DATE
         WHERE id = $2`,
        [nvId, dkId]
      );

      if (!info.tai_khoan_id) {
        const vtRes = await client.query(
          `SELECT id FROM vai_tro WHERE ten_vai_tro = 'HocVien' LIMIT 1`
        );
        const vaiTroHocVienId = vtRes.rows[0]?.id || 'VT06';

        const defaultUsername = info.ma_hoc_vien.toLowerCase();
        const defaultPassword = info.so_dien_thoai || '123456';
        const passwordHash = await bcrypt.hash(defaultPassword, 10);

        const tkRes = await client.query(
          `INSERT INTO tai_khoan (vai_tro_id, username, password_hash, trang_thai)
           VALUES ($1, $2, $3, 'Hoạt động')
           RETURNING id, username`,
          [vaiTroHocVienId, defaultUsername, passwordHash]
        );

        await client.query(
          `UPDATE nguoi_dung SET tai_khoan_id = $1 WHERE id = $2`,
          [tkRes.rows[0].id, info.nguoi_dung_id]
        );

        taiKhoanMoiCap = {
          username: tkRes.rows[0].username,
          password_mac_dinh: defaultPassword,
        };
      }
    }

    await client.query('COMMIT');
    return ok(
      res,
      {
        giao_dich: gdRes.rows[0],
        tai_khoan_moi_cap: taiKhoanMoiCap,
      },
      loaiGD === 'Thu học phí'
        ? 'Thu học phí trọn gói và cấp tài khoản học viên thành công.'
        : 'Lập phiếu hoàn học phí thành công.',
      201
    );
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return fail(res, 'Số biên lai này đã tồn tại trên hệ thống.', 409);
    }
    next(error);
  } finally {
    client.release();
  }
};

module.exports = { getAllGiaoDichHocPhi, getCongNoByDangKyId, createGiaoDichHocPhi };