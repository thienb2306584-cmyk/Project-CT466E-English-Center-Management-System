const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllBangLuong = async (req, res, next) => {
  try {
    const { thang_nam, thang, nam, trang_thai_duyet } = req.query;
    const values = [];
    const conditions = [];

    if (thang_nam && String(thang_nam).trim() !== '') {
      values.push(String(thang_nam).trim());
      conditions.push(`l.thang_nam = $${values.length}`);
    } else if (thang && nam && Number.isInteger(Number(thang)) && Number.isInteger(Number(nam))) {
      const formatted = `${String(Number(thang)).padStart(2, '0')}/${Number(nam)}`;
      values.push(formatted);
      conditions.push(`l.thang_nam = $${values.length}`);
    }

    if (trang_thai_duyet && String(trang_thai_duyet).trim() !== '') {
      values.push(String(trang_thai_duyet).trim());
      conditions.push(`l.trang_thai_duyet = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         l.*,
         nv.ma_nhan_vien,
         nd.ho_ten AS ten_nhan_vien
       FROM luong l
       JOIN nhan_vien nv ON l.nhan_vien_id = nv.id
       JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY l.id DESC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách lương thành công.');
  } catch (error) {
    next(error);
  }
};

// 2. TỰ ĐỘNG TÍNH LƯƠNG THÁNG
const tinhLuongThang = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { thang, nam } = req.body;
    const m = Number(thang);
    const y = Number(nam);

    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2000) {
      return fail(res, 'Tháng hoặc năm tính lương không hợp lệ.', 400);
    }

    const thangNam = `${String(m).padStart(2, '0')}/${y}`;
    await client.query('BEGIN');

    const nvRes = await client.query(
      `SELECT 
         nv.id AS nhan_vien_id,
         COALESCE(nv.luong_co_ban, 0) AS luong_co_ban,
         COALESCE(nv.don_gia_day, 0) AS don_gia_day,
         COALESCE(SUM(cc.so_cong), 0) AS tong_so_cong
       FROM nhan_vien nv
       LEFT JOIN cham_cong cc 
         ON nv.id = cc.nhan_vien_id
         AND EXTRACT(MONTH FROM cc.ngay_cham_cong) = $1
         AND EXTRACT(YEAR FROM cc.ngay_cham_cong) = $2
       GROUP BY nv.id, nv.luong_co_ban, nv.don_gia_day`,
      [m, y]
    );

    const danhSachLuong = [];
    for (const nv of nvRes.rows) {
      const luongCoBan = Number(nv.luong_co_ban);
      const donGia = Number(nv.don_gia_day);
      const tongCong = Number(nv.tong_so_cong);
      const tongTien = luongCoBan + tongCong * donGia;

      await client.query(
        `DELETE FROM luong WHERE nhan_vien_id = $1 AND thang_nam = $2 AND trang_thai_duyet = 'Chờ duyệt'`,
        [nv.nhan_vien_id, thangNam]
      );

      const insertRes = await client.query(
        `INSERT INTO luong (
           nhan_vien_id, loai_giao_dich, thang_nam,
           so_gio_can_cu, so_cong_can_cu, don_gia, so_tien, trang_thai_duyet
         )
         VALUES ($1, 'Lương tháng', $2, 0, $3, $4, $5, 'Chờ duyệt')
         RETURNING *`,
        [nv.nhan_vien_id, thangNam, tongCong, donGia, tongTien]
      );
      danhSachLuong.push(insertRes.rows[0]);
    }

    await client.query('COMMIT');
    return ok(res, danhSachLuong, `Đã chốt bảng lương tháng ${thangNam} cho ${danhSachLuong.length} nhân sự.`, 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const xacNhanChiTraLuong = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return fail(res, 'ID phiếu lương không hợp lệ.', 400);
    }

    let nguoiDuyetNvId = null;
    if (req.user?.id) {
      const nvDuyet = await pool.query(
        `SELECT id FROM nhan_vien WHERE nguoi_dung_id = $1`,
        [req.user.id]
      );
      if (nvDuyet.rows.length > 0) {
        nguoiDuyetNvId = nvDuyet.rows[0].id;
      }
    }

    const result = await pool.query(
      `UPDATE luong
       SET trang_thai_duyet = 'Đã duyệt',
           nguoi_duyet_id = $1
       WHERE id = $2
       RETURNING *`,
      [nguoiDuyetNvId, id]
    );

    if (result.rows.length === 0) {
      return fail(res, 'Không tìm thấy phiếu lương.', 404);
    }

    return ok(res, result.rows[0], 'Xác nhận duyệt chi trả lương thành công.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllBangLuong,
  tinhLuongThang,
  xacNhanChiTraLuong,
};