const pool = require('../config/db');
const { ok, fail } = require('../utils/response');

const getDashboardTongQuan = async (req, res, next) => {
  try {
    const [hocVienRes, lopHocRes, doanhThuRes, diemDanhRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS tong_hoc_vien FROM hoc_vien`),
      pool.query(`SELECT COUNT(*)::int AS lop_dang_mo FROM lop_hoc WHERE trang_thai = 'Đang diễn ra'`),
      pool.query(
        `SELECT COALESCE(SUM(so_tien), 0)::numeric AS doanh_thu_thang
         FROM giao_dich_hoc_phi
         WHERE loai_giao_dich = 'Thu học phí'
           AND EXTRACT(MONTH FROM ngay_giao_dich) = EXTRACT(MONTH FROM CURRENT_DATE)
           AND EXTRACT(YEAR FROM ngay_giao_dich) = EXTRACT(YEAR FROM CURRENT_DATE)`
      ),
      pool.query(
        `SELECT 
           COUNT(*)::int AS tong_luot,
           COUNT(*) FILTER (WHERE trang_thai = 'Có mặt')::int AS co_mat
         FROM diem_danh`
      ),
    ]);

    const tongLuot = diemDanhRes.rows[0].tong_luot;
    const tyLeChuyenCan = tongLuot > 0 ? Math.round((diemDanhRes.rows[0].co_mat / tongLuot) * 100) : 100;

    return ok(
      res,
      {
        tong_hoc_vien: hocVienRes.rows[0].tong_hoc_vien,
        lop_dang_mo: lopHocRes.rows[0].lop_dang_mo,
        doanh_thu_thang: Number(doanhThuRes.rows[0].doanh_thu_thang),
        ty_le_chuyen_can: tyLeChuyenCan,
      },
      'Lấy thống kê tổng quan thành công.'
    );
  } catch (error) {
    next(error);
  }
};

const getDoanhThuTheoThang = async (req, res, next) => {
  try {
    const rawNam = req.query.nam;
    const nam = rawNam !== undefined && String(rawNam).trim() !== ''
        ? Number(rawNam)
        : new Date().getFullYear();
    if (!nam || nam > 2100 || nam < 0 || !Number.isInteger(Number(nam))) {
      return fail(res, 'Năm không hợp lệ', 404);
    }
    const query = await pool.query(` 
      SELECT 
        EXTRACT(MONTH FROM ngay_giao_dich)::int AS thang,
        COALESCE(SUM(so_tien), 0)::numeric AS tong_doanh_thu
      FROM giao_dich_hoc_phi
      WHERE loai_giao_dich = 'Thu học phí'
        AND EXTRACT(YEAR FROM ngay_giao_dich) = $1
      GROUP BY thang
      ORDER BY thang ASC
      `, [nam]
    );
    return ok(res, query.rows, `Lấy biểu đồ doanh thu năm ${nam} thành công.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardTongQuan,
  getDoanhThuTheoThang,
};