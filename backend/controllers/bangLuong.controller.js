const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getAllBangLuong = async (req, res, next) => {
  try {
    const { thang, nam, trang_thai } = req.query;
    const values = [];
    const conditions = [];

    if (thang && String(thang).trim() !== '' && Number.isInteger(Number(thang))) {
      values.push(Number(thang));
      conditions.push(`bl.thang = $${values.length}`);
    }
    if (nam && String(nam).trim() !== '' && Number.isInteger(Number(nam))) {
      values.push(Number(nam));
      conditions.push(`bl.nam = $${values.length}`);
    }
    if (trang_thai && String(trang_thai).trim() !== '') {
      values.push(String(trang_thai).trim());
      conditions.push(`bl.trang_thai = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT 
         bl.*,
         nv.ma_nhan_vien, nv.chuc_vu,
         nd.ho_ten AS ten_nhan_vien
       FROM bang_luong bl
       JOIN nhan_vien nv ON bl.nhan_vien_id = nv.id
       JOIN nguoi_dung nd ON nv.nguoi_dung_id = nd.id
       ${whereClause}
       ORDER BY bl.nam DESC, bl.thang DESC, nd.ho_ten ASC`,
      values
    );

    return ok(res, result.rows, 'Lấy danh sách bảng lương thành công.');
  } catch (error) {
    next(error);
  }
};

const tinhLuongThang = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { thang, nam } = req.body;
    const m = Number(thang);
    const y = Number(nam);

    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2000) {
      return fail(res, 'Tháng hoặc năm tính lương không hợp lệ.', 400);
    }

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
       WHERE nv.trang_thai = 'Đang làm việc'
       GROUP BY nv.id, nv.luong_co_ban, nv.don_gia_day`,
      [m, y]
    );

    const danhSachLuong = [];
    for (const nv of nvRes.rows) {
      const luongCoBan = Number(nv.luong_co_ban);
      const donGiaDay = Number(nv.don_gia_day);
      const tongCong = Number(nv.tong_so_cong);
      const tongThucLanh = luongCoBan + tongCong * donGiaDay;

      await client.query(
        `DELETE FROM bang_luong WHERE nhan_vien_id = $1 AND thang = $2 AND nam = $3 AND trang_thai = 'Chưa chi trả'`,
        [nv.nhan_vien_id, m, y]
      );

      const insertRes = await client.query(
        `INSERT INTO bang_luong (nhan_vien_id, thang, nam, tong_so_cong, luong_co_ban, tong_luong, trang_thai)
         VALUES ($1, $2, $3, $4, $5, $6, 'Chưa chi trả')
         RETURNING *`,
        [nv.nhan_vien_id, m, y, tongCong, luongCoBan, tongThucLanh]
      );
      danhSachLuong.push(insertRes.rows[0]);
    }

    await client.query('COMMIT');
    return ok(res, danhSachLuong, `Đã chốt bảng lương tháng ${m}/${y} cho ${danhSachLuong.length} nhân sự.`, 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};


const xacNhanChiTraLuong = async (req, res, next) => {
    try {
        const id = req.params.id;
        if(!id || id <= 0 || !Number.isInteger(Number(id))){
            return fail(res,'Phiếu lương không hợp lệ', 404);
        }

        const query = await pool.query(
            `
            UPDATE bang_luong
            SET trang_thai = 'Đã chi trả',
            ngay_chi_tra = CURRENT_DATE,
            WHERE id = $1
            RETURNING *
            `, [id]
        );
        if(query.rows.length === 0) return fail(res,'Không tìm thấy phiếu lương', 404);
        return ok(res, query.rows[0], 'Xác nhận chi trả lương thành công.');
    } catch (error) {
        next(error);
    }
};

module.exports = {
  getAllBangLuong,
  tinhLuongThang,
  xacNhanChiTraLuong,
};