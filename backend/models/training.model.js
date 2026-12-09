const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { AppError } = require('../utils/response');
const { generateId, PREFIXES } = require('../utils/idGenerator');
const { normalizeSkillScores, calculateEntryScore, suggestStartingCourse } = require('../utils/scoring');

// Helper chuyển đổi thứ Việt Nam (2=T2..7=T7, 8=CN) sang JS getDay() (0=CN, 1=T2..6=T7)
const VN_DAY_TO_JS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 0 };
const VN_DAY_LABEL = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'CN' };

function parseDateUTC(dateStr) {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateUTC(dt) {
  return dt.toISOString().slice(0, 10);
}

function generateSessionDates(startDateStr, daysVN, totalSessions) {
  const jsDays = new Set(daysVN.map((d) => VN_DAY_TO_JS[Number(d)]).filter((v) => v !== undefined));
  if (jsDays.size === 0) throw new AppError('Vui lòng chọn ít nhất 1 ngày học trong tuần (2-8)', 400);

  const sessions = [];
  const cursor = parseDateUTC(startDateStr);
  let safety = 0;
  while (sessions.length < totalSessions && safety < 1000) {
    if (jsDays.has(cursor.getUTCDay())) {
      sessions.push({
        BuoiThu: sessions.length + 1,
        NgayHoc: formatDateUTC(cursor),
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safety += 1;
  }
  return sessions;
}

// ======================== INSTRUCTORS DROPDOWN ========================
async function listActiveInstructors() {
  const { rows } = await db.query(
    `SELECT ns.MaNhanSu, ns.HoTen, ns.ChuyenMon, ns.TrinhDo, ns.Email
     FROM ho_so_nhan_su ns
     JOIN tai_khoan tk ON tk.MaTaiKhoan = ns.MaTaiKhoan
     WHERE tk.MaVaiTro = 'GIANG_VIEN' AND tk.TrangThai = 'HOAT_DONG' AND ns.TrangThai = 'DANG_LAM_VIEC'
     ORDER BY ns.HoTen ASC`
  );
  return rows.map((r) => ({
    MaNhanSu: r.manhansu,
    HoTen: r.hoten,
    ChuyenMon: r.chuyenmon,
    TrinhDo: r.trinhdo,
    Email: r.email,
  }));
}

// ======================== UC12: QUẢN LÝ LỘ TRÌNH ========================
async function listRoadmaps({ search = '', trangThai = '' } = {}) {
  const params = [];
  const where = [`lt.TrangThai <> 'DA_XOA'`];
  if (trangThai) {
    params.push(trangThai);
    where.push(`lt.TrangThai = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(lt.MaLoTrinh ILIKE $${idx} OR lt.TenLoTrinh ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT lt.MaLoTrinh, lt.TenLoTrinh, lt.MoTa, lt.TrangThai, lt.NgayCapNhat,
            COUNT(kh.MaKhoaHoc) FILTER (WHERE kh.TrangThai <> 'DA_XOA')::INT AS SoKhoaHoc,
            COALESCE(SUM(kh.HocPhi) FILTER (WHERE kh.TrangThai <> 'DA_XOA'), 0)::BIGINT AS TongHocPhiLoTrinh
     FROM lo_trinh lt
     LEFT JOIN khoa_hoc kh ON kh.MaLoTrinh = lt.MaLoTrinh
     WHERE ${where.join(' AND ')}
     GROUP BY lt.MaLoTrinh
     ORDER BY lt.NgayCapNhat DESC, lt.MaLoTrinh ASC`,
    params
  );

  return rows.map((r) => ({
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    MoTa: r.mota,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
    SoKhoaHoc: r.sokhoahoc,
    TongHocPhiLoTrinh: Number(r.tonghocphilotrinh),
  }));
}

async function createRoadmap({ MaLoTrinh, TenLoTrinh, MoTa }) {
  if (!TenLoTrinh || !String(TenLoTrinh).trim()) {
    throw new AppError('Vui lòng nhập tên lộ trình đào tạo', 400);
  }
  const code = MaLoTrinh && String(MaLoTrinh).trim()
    ? String(MaLoTrinh).trim().toUpperCase()
    : generateId(PREFIXES.LO_TRINH);

  const dup = await db.query(`SELECT 1 FROM lo_trinh WHERE MaLoTrinh = $1`, [code]);
  if (dup.rows.length > 0) {
    throw new AppError(`Mã lộ trình ${code} đã tồn tại`, 409);
  }

  const { rows } = await db.query(
    `INSERT INTO lo_trinh (MaLoTrinh, TenLoTrinh, MoTa, TrangThai)
     VALUES ($1, $2, $3, 'DANG_MO')
     RETURNING *`,
    [code, TenLoTrinh.trim(), MoTa ? MoTa.trim() : null]
  );
  const r = rows[0];
  return {
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    MoTa: r.mota,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
    SoKhoaHoc: 0,
  };
}

async function updateRoadmap(maLoTrinh, { TenLoTrinh, MoTa, TrangThai }) {
  if (!TenLoTrinh || !String(TenLoTrinh).trim()) {
    throw new AppError('Tên lộ trình không được để trống', 400);
  }
  if (TrangThai && !['DANG_MO', 'NGUNG_MO'].includes(TrangThai)) {
    throw new AppError('Trạng thái lộ trình không hợp lệ', 400);
  }

  const { rows } = await db.query(
    `UPDATE lo_trinh
     SET TenLoTrinh = $1, MoTa = $2, TrangThai = COALESCE($3, TrangThai), NgayCapNhat = CURRENT_TIMESTAMP
     WHERE MaLoTrinh = $4 AND TrangThai <> 'DA_XOA'
     RETURNING *`,
    [TenLoTrinh.trim(), MoTa ? MoTa.trim() : null, TrangThai || null, maLoTrinh]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy lộ trình', 404);
  const r = rows[0];
  return {
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    MoTa: r.mota,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
  };
}

async function softDeleteRoadmap(maLoTrinh, lyDo, maTaiKhoan) {
  if (!lyDo || !String(lyDo).trim()) throw new AppError('Vui lòng nhập lý do xóa lộ trình', 400);

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT 1 FROM lo_trinh WHERE MaLoTrinh = $1 AND TrangThai <> 'DA_XOA'`,
      [maLoTrinh]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy lộ trình', 404);

    const { rows: courses } = await client.query(
      `SELECT 1 FROM khoa_hoc WHERE MaLoTrinh = $1 AND TrangThai <> 'DA_XOA' LIMIT 1`,
      [maLoTrinh]
    );
    if (courses.length > 0) {
      throw new AppError('Không thể xóa lộ trình đang có khóa học hoạt động', 400);
    }

    const { rows: regs } = await client.query(
      `SELECT 1 FROM dang_ky_lo_trinh WHERE MaLoTrinh = $1 AND TrangThaiHocTap IN ('CHO_THANH_TOAN', 'DANG_HOC') LIMIT 1`,
      [maLoTrinh]
    );
    if (regs.length > 0) {
      throw new AppError('Không thể xóa lộ trình đang có học viên theo học hoặc chờ thanh toán', 400);
    }

    await client.query(
      `UPDATE lo_trinh SET TrangThai = 'DA_XOA', NgayCapNhat = CURRENT_TIMESTAMP WHERE MaLoTrinh = $1`,
      [maLoTrinh]
    );
    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'lo_trinh', $2, $3)`,
      [maTaiKhoan, maLoTrinh, lyDo.trim()]
    );
  });
}

// ======================== UC13: QUẢN LÝ KHÓA HỌC ========================
async function listCourses({ maLoTrinh = '', search = '' } = {}) {
  const params = [];
  const where = [`kh.TrangThai <> 'DA_XOA'`];
  if (maLoTrinh) {
    params.push(maLoTrinh);
    where.push(`kh.MaLoTrinh = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(kh.MaKhoaHoc ILIKE $${idx} OR kh.TenKhoaHoc ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT kh.*, lt.TenLoTrinh
     FROM khoa_hoc kh
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     WHERE ${where.join(' AND ')}
     ORDER BY kh.MaLoTrinh ASC, kh.ThuTu ASC`,
    params
  );

  return rows.map((r) => ({
    MaKhoaHoc: r.makhoahoc,
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    TenKhoaHoc: r.tenkhoahoc,
    ThuTu: r.thutu,
    DiemDauVaoToiThieu: Number(r.diemdauvaotoithieu),
    TongSoBuoi: r.tongsobuoi,
    SoBuoiTrongTuan: r.sobuoitrongtuan,
    HocPhi: Number(r.hocphi),
    MoTa: r.mota,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
  }));
}

async function createCourse(data) {
  const { MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa } = data;
  if (!MaLoTrinh) throw new AppError('Vui lòng chọn lộ trình', 400);
  if (!TenKhoaHoc || !String(TenKhoaHoc).trim()) throw new AppError('Vui lòng nhập tên khóa học', 400);

  const thuTu = parseInt(ThuTu, 10);
  const tongSoBuoi = parseInt(TongSoBuoi, 10);
  const soBuoiTuan = parseInt(SoBuoiTrongTuan || 3, 10);
  const diemMin = Number(DiemDauVaoToiThieu ?? 0);
  const hocPhi = Number(HocPhi ?? 0);

  if (!Number.isInteger(thuTu) || thuTu < 1) throw new AppError('Thứ tự cấp độ phải là số nguyên >= 1', 400);
  if (!Number.isInteger(tongSoBuoi) || tongSoBuoi < 1) throw new AppError('Tổng số buổi phải >= 1', 400);
  if (!Number.isInteger(soBuoiTuan) || soBuoiTuan < 1 || soBuoiTuan > 7) throw new AppError('Số buổi/tuần phải từ 1 đến 7', 400);
  if (Number.isNaN(diemMin) || diemMin < 0) throw new AppError('Điểm đầu vào tối thiểu phải >= 0', 400);
  if (Number.isNaN(hocPhi) || hocPhi < 0) throw new AppError('Học phí phải >= 0', 400);

  const code = MaKhoaHoc && String(MaKhoaHoc).trim()
    ? String(MaKhoaHoc).trim().toUpperCase()
    : generateId(PREFIXES.KHOA_HOC);

  const dupCode = await db.query(`SELECT 1 FROM khoa_hoc WHERE MaKhoaHoc = $1`, [code]);
  if (dupCode.rows.length > 0) throw new AppError(`Mã khóa học ${code} đã tồn tại`, 409);

  const dupOrder = await db.query(
    `SELECT 1 FROM khoa_hoc WHERE MaLoTrinh = $1 AND ThuTu = $2`,
    [MaLoTrinh, thuTu]
  );
  if (dupOrder.rows.length > 0) {
    throw new AppError(`Thứ tự cấp độ ${thuTu} đã tồn tại trong lộ trình này`, 409);
  }

  const { rows } = await db.query(
    `INSERT INTO khoa_hoc
       (MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa, TrangThai)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'DANG_MO')
     RETURNING *`,
    [code, MaLoTrinh, TenKhoaHoc.trim(), thuTu, diemMin, tongSoBuoi, soBuoiTuan, hocPhi, MoTa ? MoTa.trim() : null]
  );
  const r = rows[0];
  return {
    MaKhoaHoc: r.makhoahoc,
    MaLoTrinh: r.malotrinh,
    TenKhoaHoc: r.tenkhoahoc,
    ThuTu: r.thutu,
    DiemDauVaoToiThieu: Number(r.diemdauvaotoithieu),
    TongSoBuoi: r.tongsobuoi,
    SoBuoiTrongTuan: r.sobuoitrongtuan,
    HocPhi: Number(r.hocphi),
    MoTa: r.mota,
    TrangThai: r.trangthai,
  };
}

async function updateCourse(maKhoaHoc, data) {
  const { TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, TongSoBuoi, SoBuoiTrongTuan, HocPhi, MoTa, TrangThai } = data;
  if (!TenKhoaHoc || !String(TenKhoaHoc).trim()) throw new AppError('Tên khóa học không được để trống', 400);

  const existing = await db.query(
    `SELECT * FROM khoa_hoc WHERE MaKhoaHoc = $1 AND TrangThai <> 'DA_XOA'`,
    [maKhoaHoc]
  );
  if (!existing.rows[0]) throw new AppError('Không tìm thấy khóa học', 404);

  const thuTu = parseInt(ThuTu ?? existing.rows[0].thutu, 10);
  const tongSoBuoi = parseInt(TongSoBuoi ?? existing.rows[0].tongsobuoi, 10);
  const soBuoiTuan = parseInt(SoBuoiTrongTuan ?? existing.rows[0].sobuoitrongtuan, 10);
  const diemMin = Number(DiemDauVaoToiThieu ?? existing.rows[0].diemdauvaotoithieu);
  const hocPhi = Number(HocPhi ?? existing.rows[0].hocphi);

  if (thuTu !== existing.rows[0].thutu) {
    const dupOrder = await db.query(
      `SELECT 1 FROM khoa_hoc WHERE MaLoTrinh = $1 AND ThuTu = $2 AND MaKhoaHoc <> $3`,
      [existing.rows[0].malotrinh, thuTu, maKhoaHoc]
    );
    if (dupOrder.rows.length > 0) {
      throw new AppError(`Thứ tự ${thuTu} đã tồn tại trong lộ trình`, 409);
    }
  }

  const { rows } = await db.query(
    `UPDATE khoa_hoc
     SET TenKhoaHoc = $1, ThuTu = $2, DiemDauVaoToiThieu = $3, TongSoBuoi = $4,
         SoBuoiTrongTuan = $5, HocPhi = $6, MoTa = $7, TrangThai = COALESCE($8, TrangThai),
         NgayCapNhat = CURRENT_TIMESTAMP
     WHERE MaKhoaHoc = $9
     RETURNING *`,
    [TenKhoaHoc.trim(), thuTu, diemMin, tongSoBuoi, soBuoiTuan, hocPhi, MoTa ? MoTa.trim() : null, TrangThai || null, maKhoaHoc]
  );
  const r = rows[0];
  return {
    MaKhoaHoc: r.makhoahoc,
    MaLoTrinh: r.malotrinh,
    TenKhoaHoc: r.tenkhoahoc,
    ThuTu: r.thutu,
    DiemDauVaoToiThieu: Number(r.diemdauvaotoithieu),
    TongSoBuoi: r.tongsobuoi,
    SoBuoiTrongTuan: r.sobuoitrongtuan,
    HocPhi: Number(r.hocphi),
    MoTa: r.mota,
    TrangThai: r.trangthai,
  };
}

async function softDeleteCourse(maKhoaHoc, lyDo, maTaiKhoan) {
  if (!lyDo || !String(lyDo).trim()) throw new AppError('Vui lòng nhập lý do xóa khóa học', 400);

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT 1 FROM khoa_hoc WHERE MaKhoaHoc = $1 AND TrangThai <> 'DA_XOA'`,
      [maKhoaHoc]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy khóa học', 404);

    const { rows: classes } = await client.query(
      `SELECT 1 FROM lop_hoc WHERE MaKhoaHoc = $1 AND TrangThai IN ('SAP_MO', 'DANG_HOC') LIMIT 1`,
      [maKhoaHoc]
    );
    if (classes.length > 0) {
      throw new AppError('Không thể xóa khóa học đang có lớp sắp mở hoặc đang học', 400);
    }

    await client.query(
      `UPDATE khoa_hoc SET TrangThai = 'DA_XOA', NgayCapNhat = CURRENT_TIMESTAMP WHERE MaKhoaHoc = $1`,
      [maKhoaHoc]
    );
    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'khoa_hoc', $2, $3)`,
      [maTaiKhoan, maKhoaHoc, lyDo.trim()]
    );
  });
}

// ======================== UC15: QUẢN LÝ PHÒNG HỌC ========================
async function listRooms({ search = '' } = {}) {
  const params = [];
  const where = [`TrangThai <> 'DA_XOA'`];
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    where.push(`(MaPhong ILIKE $1 OR TenPhong ILIKE $1)`);
  }
  const { rows } = await db.query(
    `SELECT MaPhong, TenPhong, SucChua, TrangThai FROM phong_hoc WHERE ${where.join(' AND ')} ORDER BY MaPhong ASC`,
    params
  );
  return rows.map((r) => ({
    MaPhong: r.maphong,
    TenPhong: r.tenphong,
    SucChua: r.succhua,
    TrangThai: r.trangthai,
  }));
}

async function createRoom({ MaPhong, TenPhong, SucChua }) {
  if (!TenPhong || !String(TenPhong).trim()) throw new AppError('Vui lòng nhập tên phòng học', 400);
  const cap = parseInt(SucChua, 10);
  if (!Number.isInteger(cap) || cap <= 0) throw new AppError('Sức chứa phải là số nguyên > 0', 400);

  const code = MaPhong && String(MaPhong).trim()
    ? String(MaPhong).trim().toUpperCase()
    : generateId(PREFIXES.PHONG_HOC);

  const dup = await db.query(`SELECT 1 FROM phong_hoc WHERE MaPhong = $1`, [code]);
  if (dup.rows.length > 0) throw new AppError(`Mã phòng ${code} đã tồn tại`, 409);

  const { rows } = await db.query(
    `INSERT INTO phong_hoc (MaPhong, TenPhong, SucChua, TrangThai) VALUES ($1, $2, $3, 'SAN_SANG') RETURNING *`,
    [code, TenPhong.trim(), cap]
  );
  return {
    MaPhong: rows[0].maphong,
    TenPhong: rows[0].tenphong,
    SucChua: rows[0].succhua,
    TrangThai: rows[0].trangthai,
  };
}

async function updateRoom(maPhong, { TenPhong, SucChua, TrangThai }) {
  if (!TenPhong || !String(TenPhong).trim()) throw new AppError('Tên phòng không được để trống', 400);
  const cap = parseInt(SucChua, 10);
  if (!Number.isInteger(cap) || cap <= 0) throw new AppError('Sức chứa phải > 0', 400);

  if (TrangThai === 'BAO_TRI') {
    const { rows: busy } = await db.query(
      `SELECT TenLop FROM lop_hoc WHERE MaPhong = $1 AND TrangThai IN ('SAP_MO', 'DANG_HOC')`,
      [maPhong]
    );
    if (busy.length > 0) {
      throw new AppError(
        `Phòng đang được sử dụng cho lớp ${busy.map((b) => b.tenlop).join(', ')}. Vui lòng điều chuyển phòng trước khi bảo trì.`,
        400
      );
    }
  }

  const { rows } = await db.query(
    `UPDATE phong_hoc
     SET TenPhong = $1, SucChua = $2, TrangThai = COALESCE($3, TrangThai)
     WHERE MaPhong = $4 AND TrangThai <> 'DA_XOA'
     RETURNING *`,
    [TenPhong.trim(), cap, TrangThai || null, maPhong]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy phòng học', 404);
  return {
    MaPhong: rows[0].maphong,
    TenPhong: rows[0].tenphong,
    SucChua: rows[0].succhua,
    TrangThai: rows[0].trangthai,
  };
}

async function softDeleteRoom(maPhong, lyDo, maTaiKhoan) {
  if (!lyDo || !String(lyDo).trim()) throw new AppError('Vui lòng nhập lý do xóa phòng học', 400);
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT 1 FROM phong_hoc WHERE MaPhong = $1 AND TrangThai <> 'DA_XOA'`,
      [maPhong]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy phòng học', 404);

    const { rows: busy } = await client.query(
      `SELECT TenLop FROM lop_hoc WHERE MaPhong = $1 AND TrangThai IN ('SAP_MO', 'DANG_HOC')`,
      [maPhong]
    );
    if (busy.length > 0) {
      throw new AppError('Phòng học đang gắn với lớp sắp mở hoặc đang học, không thể xóa', 400);
    }

    await client.query(`UPDATE phong_hoc SET TrangThai = 'DA_XOA' WHERE MaPhong = $1`, [maPhong]);
    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'phong_hoc', $2, $3)`,
      [maTaiKhoan, maPhong, lyDo.trim()]
    );
  });
}

// ======================== UC14: QUẢN LÝ LỚP HỌC (SINH LỊCH & KIỂM TRA XUNG ĐỘT) ========================
async function listClasses({ maKhoaHoc = '', trangThai = '', search = '' } = {}) {
  const params = [];
  const where = [`l.TrangThai <> 'DA_XOA'`];
  if (maKhoaHoc) {
    params.push(maKhoaHoc);
    where.push(`l.MaKhoaHoc = $${params.length}`);
  }
  if (trangThai) {
    params.push(trangThai);
    where.push(`l.TrangThai = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(l.MaLop ILIKE $${idx} OR l.TenLop ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT l.*, kh.TenKhoaHoc, kh.MaLoTrinh, kh.TongSoBuoi, lt.TenLoTrinh,
            p.TenPhong, p.SucChua, ns.HoTen AS TenGiangVien,
            COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai = 'DANG_HOC')::INT AS SiSoHienTai
     FROM lop_hoc l
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     JOIN phong_hoc p ON p.MaPhong = l.MaPhong
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = l.MaGiangVien
     LEFT JOIN ghi_danh gd ON gd.MaLop = l.MaLop
     WHERE ${where.join(' AND ')}
     GROUP BY l.MaLop, kh.TenKhoaHoc, kh.MaLoTrinh, kh.TongSoBuoi, lt.TenLoTrinh, p.TenPhong, p.SucChua, ns.HoTen
     ORDER BY l.NgayBatDau DESC, l.MaLop DESC`,
    params
  );

  return rows.map((r) => ({
    MaLop: r.malop,
    MaKhoaHoc: r.makhoahoc,
    TenKhoaHoc: r.tenkhoahoc,
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    TongSoBuoi: r.tongsobuoi,
    MaPhong: r.maphong,
    TenPhong: r.tenphong,
    SucChua: r.succhua,
    MaGiangVien: r.magiangvien,
    TenGiangVien: r.tengiangvien,
    TenLop: r.tenlop,
    LichHocTuan: r.lichhoctuan,
    SiSoToiDa: r.sisotoida,
    SiSoHienTai: r.sisohientai,
    NgayBatDau: r.ngaybatdau,
    NgayKetThuc: r.ngayketthuc,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
  }));
}

async function checkScheduleConflicts(client, sessions, gioBatDau, gioKetThuc, maPhong, maGiangVien, excludeLichHoc = null) {
  const conflicts = [];
  for (const s of sessions) {
    const params = [s.NgayHoc, gioBatDau, gioKetThuc, maPhong, maGiangVien];
    let excludeClause = '';
    if (excludeLichHoc) {
      params.push(excludeLichHoc);
      excludeClause = `AND lh.MaLichHoc <> $${params.length}`;
    }

    const { rows } = await client.query(
      `SELECT lh.MaLichHoc, lh.BuoiThu, lh.NgayHoc, lh.GioBatDau, lh.GioKetThuc, lh.MaPhong, lh.MaGiangVienDay,
              l.TenLop, l.MaLop
       FROM lich_hoc lh
       JOIN lop_hoc l ON l.MaLop = lh.MaLop
       WHERE l.TrangThai <> 'DA_XOA'
         AND lh.LoaiBuoi <> 'BAO_NGHI'
         AND lh.NgayHoc = $1::DATE
         AND lh.GioBatDau < $3::TIME
         AND lh.GioKetThuc > $2::TIME
         AND (lh.MaPhong = $4 OR lh.MaGiangVienDay = $5)
         ${excludeClause}`,
      params
    );

    for (const c of rows) {
      const reasons = [];
      if (c.maphong === maPhong) reasons.push(`trùng phòng ${maPhong}`);
      if (c.magiangvienday === maGiangVien) reasons.push(`trùng giảng viên`);
      conflicts.push({
        BuoiThu: s.BuoiThu,
        NgayHoc: s.NgayHoc,
        CaHoc: `${gioBatDau} - ${gioKetThuc}`,
        XungDotVoiLop: c.tenlop,
        ChiTiet: reasons.join(' và '),
      });
    }
  }
  return conflicts;
}

async function createClass(data) {
  const {
    MaKhoaHoc,
    MaPhong,
    MaGiangVien,
    TenLop,
    ThuTrongTuan,
    GioBatDau,
    GioKetThuc,
    SiSoToiDa,
    NgayBatDau,
  } = data;

  if (!MaKhoaHoc || !MaPhong || !MaGiangVien || !TenLop || !NgayBatDau || !GioBatDau || !GioKetThuc) {
    throw new AppError('Vui lòng điền đầy đủ thông tin lớp học', 400);
  }
  if (GioKetThuc <= GioBatDau) {
    throw new AppError('Giờ kết thúc phải lớn hơn giờ bắt đầu', 400);
  }
  const daysVN = Array.isArray(ThuTrongTuan) ? ThuTrongTuan.map(Number) : [];
  if (daysVN.length === 0) {
    throw new AppError('Vui lòng chọn các thứ học trong tuần', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: courseRows } = await client.query(
      `SELECT MaKhoaHoc, TenKhoaHoc, TongSoBuoi FROM khoa_hoc WHERE MaKhoaHoc = $1 AND TrangThai = 'DANG_MO'`,
      [MaKhoaHoc]
    );
    if (!courseRows[0]) throw new AppError('Khóa học không tồn tại hoặc đã ngừng mở', 404);

    const { rows: roomRows } = await client.query(
      `SELECT MaPhong, TenPhong, SucChua, TrangThai FROM phong_hoc WHERE MaPhong = $1`,
      [MaPhong]
    );
    if (!roomRows[0] || roomRows[0].trangthai !== 'SAN_SANG') {
      throw new AppError('Phòng học không tồn tại hoặc đang bảo trì', 400);
    }

    const maxSeats = parseInt(SiSoToiDa, 10);
    if (!Number.isInteger(maxSeats) || maxSeats <= 0) {
      throw new AppError('Sĩ số tối đa phải > 0', 400);
    }
    if (maxSeats > roomRows[0].succhua) {
      throw new AppError(
        `Sĩ số tối đa (${maxSeats}) vượt quá sức chứa của ${roomRows[0].tenphong} (${roomRows[0].succhua} chỗ)`,
        400
      );
    }

    const { rows: gvRows } = await client.query(
      `SELECT MaNhanSu, HoTen, TrangThai FROM ho_so_nhan_su WHERE MaNhanSu = $1`,
      [MaGiangVien]
    );
    if (!gvRows[0] || gvRows[0].trangthai !== 'DANG_LAM_VIEC') {
      throw new AppError('Giảng viên không tồn tại hoặc đã nghỉ việc', 400);
    }

    const sessions = generateSessionDates(NgayBatDau, daysVN, courseRows[0].tongsobuoi);
    const conflicts = await checkScheduleConflicts(client, sessions, GioBatDau, GioKetThuc, MaPhong, MaGiangVien);
    if (conflicts.length > 0) {
      const sample = conflicts.slice(0, 3).map(
        (c) => `Buổi ${c.BuoiThu} (${c.NgayHoc} ${c.CaHoc}): ${c.ChiTiet} với lớp ${c.XungDotVoiLop}`
      );
      throw new AppError(
        `Phát hiện ${conflicts.length} buổi bị xung đột lịch: ${sample.join('; ')}`,
        409,
        { conflicts }
      );
    }

    const lichHocTuan = `${daysVN.sort((a, b) => a - b).map((d) => VN_DAY_LABEL[d]).join(' - ')} (${GioBatDau} - ${GioKetThuc})`;
    const ngayKetThuc = sessions[sessions.length - 1].NgayHoc;
    const maLop = generateId(PREFIXES.LOP_HOC);

    await client.query(
      `INSERT INTO lop_hoc
         (MaLop, MaKhoaHoc, MaPhong, MaGiangVien, TenLop, LichHocTuan, SiSoToiDa, NgayBatDau, NgayKetThuc, TrangThai)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'SAP_MO')`,
      [maLop, MaKhoaHoc, MaPhong, MaGiangVien, TenLop.trim(), lichHocTuan, maxSeats, sessions[0].NgayHoc, ngayKetThuc]
    );

    const usedIds = new Set();
    for (const s of sessions) {
      let maLich = generateId(PREFIXES.LICH_HOC);
      while (usedIds.has(maLich)) maLich = generateId(PREFIXES.LICH_HOC);
      usedIds.add(maLich);

      await client.query(
        `INSERT INTO lich_hoc
           (MaLichHoc, MaLop, MaGiangVienDay, MaPhong, BuoiThu, NgayHoc, GioBatDau, GioKetThuc, LoaiBuoi, GhiChu)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'BINH_THUONG', NULL)`,
        [maLich, maLop, MaGiangVien, MaPhong, s.BuoiThu, s.NgayHoc, GioBatDau, GioKetThuc]
      );
    }

    return {
      MaLop: maLop,
      TenLop: TenLop.trim(),
      LichHocTuan: lichHocTuan,
      NgayBatDau: sessions[0].NgayHoc,
      NgayKetThuc: ngayKetThuc,
      SoBuoiDaSinh: sessions.length,
    };
  });
}

async function updateClass(maLop, { TenLop, TrangThai, SiSoToiDa }) {
  const { rows: existing } = await db.query(
    `SELECT l.*, p.SucChua FROM lop_hoc l JOIN phong_hoc p ON p.MaPhong = l.MaPhong WHERE l.MaLop = $1 AND l.TrangThai <> 'DA_XOA'`,
    [maLop]
  );
  if (!existing[0]) throw new AppError('Không tìm thấy lớp học', 404);

  if (SiSoToiDa && Number(SiSoToiDa) > existing[0].succhua) {
    throw new AppError(`Sĩ số tối đa không được vượt quá sức chứa phòng (${existing[0].succhua})`, 400);
  }
  if (TrangThai && !['SAP_MO', 'DANG_HOC', 'DA_KET_THUC'].includes(TrangThai)) {
    throw new AppError('Trạng thái lớp học không hợp lệ', 400);
  }

  const { rows } = await db.query(
    `UPDATE lop_hoc
     SET TenLop = COALESCE($1, TenLop),
         TrangThai = COALESCE($2, TrangThai),
         SiSoToiDa = COALESCE($3, SiSoToiDa),
         NgayCapNhat = CURRENT_TIMESTAMP
     WHERE MaLop = $4
     RETURNING *`,
    [TenLop ? TenLop.trim() : null, TrangThai || null, SiSoToiDa || null, maLop]
  );
  return {
    MaLop: rows[0].malop,
    TenLop: rows[0].tenlop,
    TrangThai: rows[0].trangthai,
    SiSoToiDa: rows[0].sisotoida,
  };
}

async function softDeleteClass(maLop, lyDo, maTaiKhoan) {
  if (!lyDo || !String(lyDo).trim()) throw new AppError('Vui lòng nhập lý do hủy/xóa lớp', 400);

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT MaLop, TrangThai FROM lop_hoc WHERE MaLop = $1 AND TrangThai <> 'DA_XOA'`,
      [maLop]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy lớp học', 404);
    if (rows[0].trangthai !== 'SAP_MO') {
      throw new AppError('Chỉ được hủy/xóa lớp đang ở trạng thái SAP_MO', 400);
    }

    const { rows: enrolled } = await client.query(
      `SELECT 1 FROM ghi_danh WHERE MaLop = $1 AND TrangThai = 'DANG_HOC' LIMIT 1`,
      [maLop]
    );
    if (enrolled.length > 0) {
      throw new AppError('Lớp học đã có học viên ghi danh, không thể hủy lớp', 400);
    }

    await client.query(
      `UPDATE lop_hoc SET TrangThai = 'DA_XOA', NgayCapNhat = CURRENT_TIMESTAMP WHERE MaLop = $1`,
      [maLop]
    );
    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'lop_hoc', $2, $3)`,
      [maTaiKhoan, maLop, lyDo.trim()]
    );
  });
}

// ======================== UC16: QUẢN LÝ BUỔI HỌC (BÁO NGHỈ / DẠY BÙ / DẠY THAY) ========================
async function listClassSchedules(maLop) {
  const { rows } = await db.query(
    `SELECT lh.MaLichHoc, lh.MaLop, lh.MaGiangVienDay, ns.HoTen AS TenGiangVienDay,
            lh.MaPhong, p.TenPhong, lh.BuoiThu, lh.NgayHoc, lh.GioBatDau, lh.GioKetThuc,
            lh.LoaiBuoi, lh.GhiChu
     FROM lich_hoc lh
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = lh.MaGiangVienDay
     JOIN phong_hoc p ON p.MaPhong = lh.MaPhong
     WHERE lh.MaLop = $1
     ORDER BY lh.BuoiThu ASC`,
    [maLop]
  );
  return rows.map((r) => ({
    MaLichHoc: r.malichhoc,
    MaLop: r.malop,
    MaGiangVienDay: r.magiangvienday,
    TenGiangVienDay: r.tengiangvienday,
    MaPhong: r.maphong,
    TenPhong: r.tenphong,
    BuoiThu: r.buoithu,
    NgayHoc: r.ngayhoc,
    GioBatDau: String(r.giobatdau).slice(0, 5),
    GioKetThuc: String(r.gioketthuc).slice(0, 5),
    LoaiBuoi: r.loaibuoi,
    GhiChu: r.ghichu,
  }));
}

async function markSessionLeave(maLichHoc, ghiChu) {
  if (!ghiChu || !String(ghiChu).trim()) throw new AppError('Vui lòng nhập lý do báo nghỉ', 400);

  const { rows } = await db.query(
    `UPDATE lich_hoc
     SET LoaiBuoi = 'BAO_NGHI', GhiChu = $1
     WHERE MaLichHoc = $2
     RETURNING *`,
    [ghiChu.trim(), maLichHoc]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy buổi học', 404);
  return rows[0];
}

async function scheduleMakeupSession(maLichHoc, { NgayHoc, GioBatDau, GioKetThuc, MaPhong, GhiChu }) {
  if (!NgayHoc || !GioBatDau || !GioKetThuc || !MaPhong) {
    throw new AppError('Vui lòng chọn đầy đủ ngày, giờ và phòng dạy bù', 400);
  }
  if (GioKetThuc <= GioBatDau) {
    throw new AppError('Giờ kết thúc phải lớn hơn giờ bắt đầu', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query(
      `SELECT * FROM lich_hoc WHERE MaLichHoc = $1 FOR UPDATE`,
      [maLichHoc]
    );
    if (!curRows[0]) throw new AppError('Không tìm thấy buổi học', 404);
    const cur = curRows[0];

    const conflicts = await checkScheduleConflicts(
      client,
      [{ BuoiThu: cur.buoithu, NgayHoc }],
      GioBatDau,
      GioKetThuc,
      MaPhong,
      cur.magiangvienday,
      maLichHoc
    );
    if (conflicts.length > 0) {
      throw new AppError(
        `Xung đột lịch dạy bù: ${conflicts[0].ChiTiet} với lớp ${conflicts[0].XungDotVoiLop}`,
        409,
        { conflicts }
      );
    }

    const oldDateStr = String(cur.ngayhoc).slice(0, 10);
    const note = `Dạy bù cho ngày cũ ${oldDateStr}${GhiChu ? `: ${GhiChu.trim()}` : ''}`;

    const { rows: updated } = await client.query(
      `UPDATE lich_hoc
       SET NgayHoc = $1::DATE, GioBatDau = $2::TIME, GioKetThuc = $3::TIME,
           MaPhong = $4, LoaiBuoi = 'DAY_BU', GhiChu = $5
       WHERE MaLichHoc = $6
       RETURNING *`,
      [NgayHoc, GioBatDau, GioKetThuc, MaPhong, note, maLichHoc]
    );

    // Cập nhật NgayKetThuc của lớp nếu buổi dạy bù vượt ngày kết thúc hiện tại
    await client.query(
      `UPDATE lop_hoc SET NgayKetThuc = GREATEST(NgayKetThuc, $1::DATE), NgayCapNhat = CURRENT_TIMESTAMP WHERE MaLop = $2`,
      [NgayHoc, cur.malop]
    );

    return updated[0];
  });
}

async function assignSubstituteInstructor(maLichHoc, { MaGiangVienDay, GhiChu }) {
  if (!MaGiangVienDay) throw new AppError('Vui lòng chọn giảng viên dạy thay', 400);

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query(
      `SELECT * FROM lich_hoc WHERE MaLichHoc = $1 FOR UPDATE`,
      [maLichHoc]
    );
    if (!curRows[0]) throw new AppError('Không tìm thấy buổi học', 404);
    const cur = curRows[0];

    if (cur.loaibuoi === 'BAO_NGHI') {
      throw new AppError('Buổi học đang ở trạng thái BAO_NGHI, hãy xếp dạy bù trước', 400);
    }

    const { rows: conflictRows } = await client.query(
      `SELECT l.TenLop
       FROM lich_hoc lh
       JOIN lop_hoc l ON l.MaLop = lh.MaLop
       WHERE l.TrangThai <> 'DA_XOA'
         AND lh.LoaiBuoi <> 'BAO_NGHI'
         AND lh.MaLichHoc <> $1
         AND lh.NgayHoc = $2::DATE
         AND lh.GioBatDau < $4::TIME
         AND lh.GioKetThuc > $3::TIME
         AND lh.MaGiangVienDay = $5`,
      [maLichHoc, cur.ngayhoc, cur.giobatdau, cur.gioketthuc, MaGiangVienDay]
    );
    if (conflictRows.length > 0) {
      throw new AppError(
        `Giảng viên được chọn đang bận dạy lớp ${conflictRows[0].tenlop} vào khung giờ này`,
        409
      );
    }

    const { rows: updated } = await client.query(
      `UPDATE lich_hoc
       SET MaGiangVienDay = $1, LoaiBuoi = 'DAY_THAY', GhiChu = $2
       WHERE MaLichHoc = $3
       RETURNING *`,
      [MaGiangVienDay, GhiChu ? GhiChu.trim() : 'Phân công giảng viên dạy thay', maLichHoc]
    );
    return updated[0];
  });
}

// ======================== UC17: TIẾP NHẬN GIỮ CHỖ ========================
async function listReservations({ search = '', trangThai = '' } = {}) {
  // Tự động cập nhật trạng thái quá hạn khi tra cứu nếu cần hiển thị chính xác
  await db.query(
    `UPDATE dang_ky_giu_cho
     SET TrangThai = 'HET_HIEU_LUC'
     WHERE TrangThai = 'CHO_KIEM_TRA' AND HanKiemTra < CURRENT_DATE`
  );

  const params = [];
  const where = [`gc.TrangThai <> 'DA_XOA'`];
  if (trangThai) {
    params.push(trangThai);
    where.push(`gc.TrangThai = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(gc.MaGiuCho ILIKE $${idx} OR gc.HoTen ILIKE $${idx} OR gc.SoDienThoai ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT gc.*, kh.TenKhoaHoc, kh.MaLoTrinh
     FROM dang_ky_giu_cho gc
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = gc.MaKhoaHoc
     WHERE ${where.join(' AND ')}
     ORDER BY gc.NgayDangKy DESC`,
    params
  );

  return rows.map((r) => ({
    MaGiuCho: r.magiucho,
    MaKhoaHoc: r.makhoahoc,
    TenKhoaHoc: r.tenkhoahoc,
    MaLoTrinh: r.malotrinh,
    HoTen: r.hoten,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    NgayDangKy: r.ngaydangky,
    HanKiemTra: r.hankiemtra,
    TrangThai: r.trangthai,
  }));
}

async function receiveReservation(maGiuCho) {
  const { rows } = await db.query(
    `SELECT gc.*, kh.TenKhoaHoc, kh.MaLoTrinh, (CURRENT_DATE > gc.HanKiemTra) AS is_expired
     FROM dang_ky_giu_cho gc
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = gc.MaKhoaHoc
     WHERE gc.MaGiuCho = $1 AND gc.TrangThai <> 'DA_XOA'`,
    [maGiuCho]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy phiếu giữ chỗ', 404);
  const r = rows[0];

  if (r.trangthai === 'DA_TIEP_NHAN') {
    throw new AppError('Phiếu giữ chỗ này đã được tiếp nhận trước đó', 400);
  }
  if (r.is_expired || r.trangthai === 'HET_HIEU_LUC') {
    await db.query(
      `UPDATE dang_ky_giu_cho SET TrangThai = 'HET_HIEU_LUC' WHERE MaGiuCho = $1`,
      [maGiuCho]
    );
    return {
      expired: true,
      message: 'Phiếu giữ chỗ đã hết hiệu lực, vui lòng tạo hồ sơ học viên trực tiếp mới',
      MaGiuCho: r.magiucho,
    };
  }

  await db.query(
    `UPDATE dang_ky_giu_cho SET TrangThai = 'DA_TIEP_NHAN' WHERE MaGiuCho = $1`,
    [maGiuCho]
  );

  return {
    expired: false,
    MaGiuCho: r.magiucho,
    HoTen: r.hoten,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    MaKhoaHoc: r.makhoahoc,
    TenKhoaHoc: r.tenkhoahoc,
    MaLoTrinh: r.malotrinh,
  };
}

// ======================== UC18: QUẢN LÝ HỒ SƠ HỌC VIÊN ========================
async function listStudents({ search = '' } = {}) {
  const params = [];
  const where = [`hv.TrangThai <> 'DA_XOA'`];
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(hv.MaHocVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SoDienThoai ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT hv.*, tk.TenDangNhap, tk.TrangThai AS TrangThaiTaiKhoan
     FROM hoc_vien hv
     LEFT JOIN tai_khoan tk ON tk.MaTaiKhoan = hv.MaTaiKhoan
     WHERE ${where.join(' AND ')}
     ORDER BY hv.NgayTao DESC`,
    params
  );
  return rows.map((r) => ({
    MaHocVien: r.mahocvien,
    MaTaiKhoan: r.mataikhoan,
    TenDangNhap: r.tendangnhap || null,
    TrangThaiTaiKhoan: r.trangthaitaikhoan || null,
    HoTen: r.hoten,
    NgaySinh: r.ngaysinh,
    GioiTinh: r.gioitinh,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    DiaChi: r.diachi,
    TrangThai: r.trangthai,
    NgayTao: r.ngaytao,
    NgayCapNhat: r.ngaycapnhat,
  }));
}

async function createStudent(data) {
  const { HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi, forceCreate } = data;
  if (!HoTen || !String(HoTen).trim()) throw new AppError('Vui lòng nhập họ tên học viên', 400);
  const phone = String(SoDienThoai || '').trim();
  if (!/^(0|\+84)[0-9]{8,10}$/.test(phone)) throw new AppError('Số điện thoại không hợp lệ', 400);
  if (Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(Email).trim())) {
    throw new AppError('Email không hợp lệ', 400);
  }

  if (!forceCreate) {
    const { rows: dup } = await db.query(
      `SELECT MaHocVien, HoTen, SoDienThoai, Email FROM hoc_vien WHERE SoDienThoai = $1 AND TrangThai <> 'DA_XOA'`,
      [phone]
    );
    if (dup.length > 0) {
      throw new AppError(
        `Số điện thoại ${phone} đã tồn tại trên hồ sơ ${dup[0].hoten} (${dup[0].mahocvien})`,
        409,
        { existingStudent: dup[0] }
      );
    }
  }

  const maHocVien = generateId(PREFIXES.HOC_VIEN);
  const { rows } = await db.query(
    `INSERT INTO hoc_vien (MaHocVien, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi, TrangThai)
     VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, 'HOAT_DONG')
     RETURNING *`,
    [
      maHocVien,
      HoTen.trim(),
      NgaySinh || null,
      GioiTinh || null,
      phone,
      Email ? Email.trim() : null,
      DiaChi ? DiaChi.trim() : null,
    ]
  );
  const r = rows[0];
  return {
    MaHocVien: r.mahocvien,
    MaTaiKhoan: r.mataikhoan,
    HoTen: r.hoten,
    NgaySinh: r.ngaysinh,
    GioiTinh: r.gioitinh,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    DiaChi: r.diachi,
    TrangThai: r.trangthai,
  };
}

async function updateStudent(maHocVien, data) {
  const { HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, DiaChi, TrangThai } = data;
  if (!HoTen || !String(HoTen).trim()) throw new AppError('Họ tên không được để trống', 400);
  const phone = String(SoDienThoai || '').trim();
  if (!/^(0|\+84)[0-9]{8,10}$/.test(phone)) throw new AppError('Số điện thoại không hợp lệ', 400);

  const { rows } = await db.query(
    `UPDATE hoc_vien
     SET HoTen = $1, NgaySinh = $2, GioiTinh = $3, SoDienThoai = $4, Email = $5,
         DiaChi = $6, TrangThai = COALESCE($7, TrangThai), NgayCapNhat = CURRENT_TIMESTAMP
     WHERE MaHocVien = $8 AND TrangThai <> 'DA_XOA'
     RETURNING *`,
    [
      HoTen.trim(),
      NgaySinh || null,
      GioiTinh || null,
      phone,
      Email ? Email.trim() : null,
      DiaChi ? DiaChi.trim() : null,
      TrangThai || null,
      maHocVien,
    ]
  );
  if (!rows[0]) throw new AppError('Không tìm thấy học viên', 404);
  return {
    MaHocVien: rows[0].mahocvien,
    HoTen: rows[0].hoten,
    SoDienThoai: rows[0].sodienthoai,
    Email: rows[0].email,
    TrangThai: rows[0].trangthai,
  };
}

async function softDeleteStudent(maHocVien, lyDo, maTaiKhoan) {
  if (!lyDo || !String(lyDo).trim()) throw new AppError('Vui lòng nhập lý do xóa học viên', 400);

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT 1 FROM hoc_vien WHERE MaHocVien = $1 AND TrangThai <> 'DA_XOA'`,
      [maHocVien]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy học viên', 404);

    const { rows: activeRegs } = await client.query(
      `SELECT 1 FROM dang_ky_lo_trinh WHERE MaHocVien = $1 AND TrangThaiHocTap IN ('CHO_THANH_TOAN', 'DANG_HOC') LIMIT 1`,
      [maHocVien]
    );
    if (activeRegs.length > 0) {
      throw new AppError('Học viên đang có đăng ký lộ trình hoạt động hoặc chờ thanh toán, không thể xóa', 400);
    }

    await client.query(
      `UPDATE hoc_vien SET TrangThai = 'DA_XOA', NgayCapNhat = CURRENT_TIMESTAMP WHERE MaHocVien = $1`,
      [maHocVien]
    );
    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'hoc_vien', $2, $3)`,
      [maTaiKhoan, maHocVien, lyDo.trim()]
    );
  });
}

// ======================== UC19: KIỂM TRA ĐẦU VÀO & GỢI Ý KHÓA HỌC ========================
async function listPlacementTests({ maHocVien = '' } = {}) {
  const params = [];
  let where = '';
  if (maHocVien) {
    params.push(maHocVien);
    where = `WHERE kt.MaHocVien = $1`;
  }
  const { rows } = await db.query(
    `SELECT kt.*, hv.HoTen AS TenHocVien, hv.SoDienThoai, ns.HoTen AS NguoiNhap
     FROM kiem_tra_dau_vao kt
     JOIN hoc_vien hv ON hv.MaHocVien = kt.MaHocVien
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = kt.MaNhanSu
     ${where}
     ORDER BY kt.NgayKiemTra DESC, kt.MaKetQuaDauVao DESC`,
    params
  );

  return rows.map((r) => {
    const scores = {
      DiemNghe: r.diemnghe !== null ? Number(r.diemnghe) : null,
      DiemNoi: r.diemnoi !== null ? Number(r.diemnoi) : null,
      DiemDoc: r.diemdoc !== null ? Number(r.diemdoc) : null,
      DiemViet: r.diemviet !== null ? Number(r.diemviet) : null,
    };
    return {
      MaKetQuaDauVao: r.maketquadauvao,
      MaHocVien: r.mahocvien,
      TenHocVien: r.tenhocvien,
      SoDienThoai: r.sodienthoai,
      MaGiuCho: r.magiucho,
      MaNhanSu: r.manhansu,
      NguoiNhap: r.nguoinhap,
      ...scores,
      DiemXetDauVao: calculateEntryScore(scores),
      CheDo: scores.DiemNoi === null && scores.DiemViet === null ? '2_KY_NANG' : '4_KY_NANG',
      NgayKiemTra: r.ngaykiemtra,
    };
  });
}

async function suggestCoursesForPlacement({ MaLoTrinh, ...scorePayload }) {
  const scores = normalizeSkillScores(scorePayload);
  const entryScore = calculateEntryScore(scores);

  const params = [];
  let where = `TrangThai = 'DANG_MO'`;
  if (MaLoTrinh) {
    params.push(MaLoTrinh);
    where += ` AND MaLoTrinh = $1`;
  }

  const { rows: courses } = await db.query(
    `SELECT MaKhoaHoc, MaLoTrinh, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, HocPhi
     FROM khoa_hoc
     WHERE ${where}
     ORDER BY MaLoTrinh ASC, ThuTu ASC`,
    params
  );

  const byRoadmap = {};
  for (const c of courses) {
    if (!byRoadmap[c.malotrinh]) byRoadmap[c.malotrinh] = [];
    byRoadmap[c.malotrinh].push(c);
  }

  const suggestions = Object.entries(byRoadmap).map(([lt, list]) => {
    const picked = suggestStartingCourse(list, entryScore);
    return {
      MaLoTrinh: lt,
      MaKhoaHoc: picked.makhoahoc,
      TenKhoaHoc: picked.tenkhoahoc,
      ThuTu: picked.thutu,
      DiemDauVaoToiThieu: Number(picked.diemdauvaotoithieu),
    };
  });

  return {
    DiemXetDauVao: entryScore,
    CheDo: scores.DiemNoi === null ? '2_KY_NANG' : '4_KY_NANG',
    GoiYTheoLoTrinh: suggestions,
  };
}

async function createPlacementTest(data, maNhanSu) {
  const { MaHocVien, MaGiuCho, NgayKiemTra, MaLoTrinh } = data;
  if (!MaHocVien) throw new AppError('Vui lòng chọn học viên', 400);

  const scores = normalizeSkillScores(data);
  const entryScore = calculateEntryScore(scores);

  const { rows: hvRows } = await db.query(
    `SELECT 1 FROM hoc_vien WHERE MaHocVien = $1 AND TrangThai <> 'DA_XOA'`,
    [MaHocVien]
  );
  if (!hvRows[0]) throw new AppError('Không tìm thấy hồ sơ học viên', 404);

  if (MaGiuCho) {
    const { rows: gcDup } = await db.query(
      `SELECT 1 FROM kiem_tra_dau_vao WHERE MaGiuCho = $1`,
      [MaGiuCho]
    );
    if (gcDup.length > 0) throw new AppError('Phiếu giữ chỗ này đã được gắn với một bài kiểm tra đầu vào khác', 409);
  }

  const maKetQua = generateId(PREFIXES.KIEM_TRA_DAU_VAO);
  const { rows } = await db.query(
    `INSERT INTO kiem_tra_dau_vao
       (MaKetQuaDauVao, MaHocVien, MaGiuCho, MaNhanSu, DiemNghe, DiemNoi, DiemDoc, DiemViet, NgayKiemTra)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::DATE, CURRENT_DATE))
     RETURNING *`,
    [
      maKetQua,
      MaHocVien,
      MaGiuCho || null,
      maNhanSu,
      scores.DiemNghe,
      scores.DiemNoi,
      scores.DiemDoc,
      scores.DiemViet,
      NgayKiemTra || null,
    ]
  );

  const suggestion = await suggestCoursesForPlacement({ MaLoTrinh, ...scores });

  return {
    MaKetQuaDauVao: rows[0].maketquadauvao,
    MaHocVien,
    MaGiuCho: rows[0].magiucho,
    ...scores,
    DiemXetDauVao: entryScore,
    NgayKiemTra: rows[0].ngaykiemtra,
    ...suggestion,
  };
}

// ======================== UC20: ĐĂNG KÝ LỘ TRÌNH ========================
async function listEnrollments({ search = '', trangThaiHocTap = '', trangThaiHocPhi = '' } = {}) {
  const params = [];
  const where = ['1=1'];
  if (trangThaiHocTap) {
    params.push(trangThaiHocTap);
    where.push(`dk.TrangThaiHocTap = $${params.length}`);
  }
  if (trangThaiHocPhi) {
    params.push(trangThaiHocPhi);
    where.push(`dk.TrangThaiHocPhi = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(dk.MaDangKy ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.MaHocVien ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT dk.*, hv.HoTen AS TenHocVien, hv.SoDienThoai, hv.MaTaiKhoan,
            lt.TenLoTrinh, kh.TenKhoaHoc AS TenKhoaBatDau
     FROM dang_ky_lo_trinh dk
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     JOIN khoa_hoc kh ON kh.MaLoTrinh = dk.MaLoTrinh AND kh.ThuTu = dk.ThuTuKhoaBatDau
     WHERE ${where.join(' AND ')}
     ORDER BY dk.NgayDangKy DESC, dk.MaDangKy DESC`,
    params
  );

  return rows.map((r) => ({
    MaDangKy: r.madangky,
    MaHocVien: r.mahocvien,
    TenHocVien: r.tenhocvien,
    SoDienThoai: r.sodienthoai,
    DaCapTaiKhoan: Boolean(r.mataikhoan),
    MaKetQuaDauVao: r.maketquadauvao,
    MaLoTrinh: r.malotrinh,
    TenLoTrinh: r.tenlotrinh,
    ThuTuKhoaBatDau: r.thutukhoabatdau,
    TenKhoaBatDau: r.tenkhoabatdau,
    LyDoChonKhoa: r.lydochonkhac || r.lydochonkhoa,
    TongHocPhi: Number(r.tonghocphi),
    TrangThaiHocPhi: r.trangthaihocphi,
    KetQuaTongThe: r.ketquatongthe !== null ? Number(r.ketquatongthe) : null,
    TrangThaiHocTap: r.trangthaihoctap,
    NgayDangKy: r.ngaydangky,
  }));
}

async function previewEnrollment(maHocVien, maLoTrinh, thuTuChon = null) {
  if (!maHocVien || !maLoTrinh) throw new AppError('Vui lòng chọn học viên và lộ trình', 400);

  const { rows: courses } = await db.query(
    `SELECT MaKhoaHoc, TenKhoaHoc, ThuTu, DiemDauVaoToiThieu, HocPhi, TongSoBuoi
     FROM khoa_hoc
     WHERE MaLoTrinh = $1 AND TrangThai = 'DANG_MO'
     ORDER BY ThuTu ASC`,
    [maLoTrinh]
  );
  if (courses.length === 0) throw new AppError('Lộ trình chưa có khóa học nào đang mở', 400);

  const { rows: testRows } = await db.query(
    `SELECT * FROM kiem_tra_dau_vao
     WHERE MaHocVien = $1
     ORDER BY NgayKiemTra DESC, MaKetQuaDauVao DESC
     LIMIT 1`,
    [maHocVien]
  );

  let suggestedCourse = courses.find((c) => Number(c.thutu) === 1) || courses[0];
  let entryScore = null;
  let latestTestId = null;

  if (testRows[0]) {
    const t = testRows[0];
    latestTestId = t.maketquadauvao;
    entryScore = calculateEntryScore({
      DiemNghe: t.diemnghe !== null ? Number(t.diemnghe) : null,
      DiemNoi: t.diemnoi !== null ? Number(t.diemnoi) : null,
      DiemDoc: t.diemdoc !== null ? Number(t.diemdoc) : null,
      DiemViet: t.diemviet !== null ? Number(t.diemviet) : null,
    });
    suggestedCourse = suggestStartingCourse(courses, entryScore);
  }

  const chosenOrder = thuTuChon ? Number(thuTuChon) : Number(suggestedCourse.thutu);
  const tongHocPhi = courses
    .filter((c) => Number(c.thutu) >= chosenOrder)
    .reduce((sum, c) => sum + Number(c.hocphi), 0);

  return {
    MaKetQuaDauVao: latestTestId,
    DiemXetDauVao: entryScore,
    ThuTuGoiY: Number(suggestedCourse.thutu),
    KhoaGoiY: {
      MaKhoaHoc: suggestedCourse.makhoahoc,
      TenKhoaHoc: suggestedCourse.tenkhoahoc,
      ThuTu: suggestedCourse.thutu,
    },
    DanhSachKhoa: courses.map((c) => ({
      MaKhoaHoc: c.makhoahoc,
      TenKhoaHoc: c.tenkhoahoc,
      ThuTu: c.thutu,
      DiemDauVaoToiThieu: Number(c.diemdauvaotoithieu),
      HocPhi: Number(c.hocphi),
      DuocMien: Number(c.thutu) < chosenOrder,
    })),
    TongHocPhi: tongHocPhi,
  };
}

async function createEnrollment({ MaHocVien, MaLoTrinh, ThuTuKhoaBatDau, LyDoChonKhoa, MaKetQuaDauVao }, maTaiKhoan) {
  if (!MaHocVien || !MaLoTrinh) throw new AppError('Vui lòng chọn học viên và lộ trình', 400);

  return db.withTransaction(async (client) => {
    const { rows: activeRegs } = await client.query(
      `SELECT MaDangKy FROM dang_ky_lo_trinh
       WHERE MaHocVien = $1 AND TrangThaiHocTap IN ('CHO_THANH_TOAN', 'DANG_HOC')`,
      [MaHocVien]
    );
    if (activeRegs.length > 0) {
      throw new AppError(
        'Học viên đang theo học hoặc chờ thanh toán một lộ trình khác, không thể đăng ký song song hai lộ trình',
        409
      );
    }

    const preview = await previewEnrollment(MaHocVien, MaLoTrinh, ThuTuKhoaBatDau);
    const chosenOrder = ThuTuKhoaBatDau ? Number(ThuTuKhoaBatDau) : preview.ThuTuGoiY;
    const isOverridden = chosenOrder !== preview.ThuTuGoiY;

    if (isOverridden && (!LyDoChonKhoa || !String(LyDoChonKhoa).trim())) {
      throw new AppError(
        `Khóa bắt đầu chọn (${chosenOrder}) khác với khóa hệ thống gợi ý (${preview.ThuTuGoiY}), bắt buộc nhập lý do ghi đè`,
        400
      );
    }

    const usedTestId = MaKetQuaDauVao !== undefined ? MaKetQuaDauVao : preview.MaKetQuaDauVao;
    if (usedTestId) {
      const { rows: used } = await client.query(
        `SELECT 1 FROM dang_ky_lo_trinh WHERE MaKetQuaDauVao = $1`,
        [usedTestId]
      );
      if (used.length > 0) {
        // Nếu bài test cũ đã gắn với đăng ký cũ (đã hoàn thành/thôi học), không tái sử dụng FK UNIQUE
        throw new AppError('Kết quả đầu vào này đã được sử dụng cho một hồ sơ đăng ký khác', 409);
      }
    }

    const maDangKy = generateId(PREFIXES.DANG_KY);
    const { rows: inserted } = await client.query(
      `INSERT INTO dang_ky_lo_trinh
         (MaDangKy, MaHocVien, MaKetQuaDauVao, MaLoTrinh, ThuTuKhoaBatDau, LyDoChonKhoa, TongHocPhi, TrangThaiHocPhi, TrangThaiHocTap)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'CHUA_DONG', 'CHO_THANH_TOAN')
       RETURNING *`,
      [
        maDangKy,
        MaHocVien,
        usedTestId || null,
        MaLoTrinh,
        chosenOrder,
        LyDoChonKhoa ? LyDoChonKhoa.trim() : null,
        preview.TongHocPhi,
      ]
    );

    if (isOverridden) {
      await client.query(
        `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
         VALUES ($1, 'GHI_DE_KHOA_HOC', 'dang_ky_lo_trinh', $2, $3)`,
        [
          maTaiKhoan,
          maDangKy,
          `Gợi ý thứ tự ${preview.ThuTuGoiY}, chọn thứ tự ${chosenOrder}: ${LyDoChonKhoa.trim()}`,
        ]
      );
    }

    return {
      MaDangKy: inserted[0].madangky,
      MaHocVien,
      MaLoTrinh,
      ThuTuKhoaBatDau: chosenOrder,
      TongHocPhi: Number(inserted[0].tonghocphi),
      TrangThaiHocPhi: inserted[0].trangthaihocphi,
      TrangThaiHocTap: inserted[0].trangthaihoctap,
    };
  });
}

// ======================== UC21: XẾP LỚP & GHI DANH ========================
async function getEnrollmentPlacementInfo(maDangKy) {
  const { rows: regRows } = await db.query(
    `SELECT dk.*, hv.HoTen AS TenHocVien, hv.MaTaiKhoan, lt.TenLoTrinh
     FROM dang_ky_lo_trinh dk
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     WHERE dk.MaDangKy = $1`,
    [maDangKy]
  );
  if (!regRows[0]) throw new AppError('Không tìm thấy hồ sơ đăng ký lộ trình', 404);
  const reg = regRows[0];

  const { rows: courses } = await db.query(
    `SELECT MaKhoaHoc, TenKhoaHoc, ThuTu FROM khoa_hoc
     WHERE MaLoTrinh = $1 AND TrangThai <> 'DA_XOA'
     ORDER BY ThuTu ASC`,
    [reg.malotrinh]
  );

  const { rows: enrolls } = await db.query(
    `SELECT gd.MaGhiDanh, gd.MaLop, gd.TrangThai AS TrangThaiGhiDanh,
            l.TenLop, l.MaKhoaHoc, kh.ThuTu, kq.KetQua
     FROM ghi_danh gd
     JOIN lop_hoc l ON l.MaLop = gd.MaLop
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     LEFT JOIN ket_qua_hoc_tap kq ON kq.MaGhiDanh = gd.MaGhiDanh
     WHERE gd.MaDangKy = $1
     ORDER BY kh.ThuTu ASC, gd.NgayGhiDanh DESC`,
    [maDangKy]
  );

  const activeEnroll = enrolls.find((e) => e.trangthaighidanh === 'DANG_HOC');
  let targetCourse = null;

  if (!activeEnroll) {
    const passedOrders = enrolls
      .filter((e) => e.trangthaighidanh === 'DA_HOAN_THANH' || e.ketqua === 'DAT')
      .map((e) => Number(e.thutu));
    const maxPassed = passedOrders.length > 0 ? Math.max(...passedOrders) : null;

    if (maxPassed === null) {
      targetCourse = courses.find((c) => Number(c.thutu) === Number(reg.thutukhoabatdau));
    } else {
      targetCourse = courses.find((c) => Number(c.thutu) > maxPassed) || null;
    }
  }

  let availableClasses = [];
  if (targetCourse) {
    const { rows: clsRows } = await db.query(
      `SELECT l.MaLop, l.TenLop, l.LichHocTuan, l.NgayBatDau, l.NgayKetThuc, l.SiSoToiDa, l.TrangThai,
              p.TenPhong, ns.HoTen AS TenGiangVien,
              COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai = 'DANG_HOC')::INT AS SiSoHienTai
       FROM lop_hoc l
       JOIN phong_hoc p ON p.MaPhong = l.MaPhong
       JOIN ho_so_nhan_su ns ON ns.MaNhanSu = l.MaGiangVien
       LEFT JOIN ghi_danh gd ON gd.MaLop = l.MaLop
       WHERE l.MaKhoaHoc = $1 AND l.TrangThai IN ('SAP_MO', 'DANG_HOC')
       GROUP BY l.MaLop, p.TenPhong, ns.HoTen
       HAVING COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai = 'DANG_HOC') < l.SiSoToiDa
       ORDER BY l.NgayBatDau ASC`,
      [targetCourse.makhoahoc]
    );
    availableClasses = clsRows.map((c) => ({
      MaLop: c.malop,
      TenLop: c.tenlop,
      LichHocTuan: c.lichhoctuan,
      NgayBatDau: c.ngaybatdau,
      NgayKetThuc: c.ngayketthuc,
      SiSoToiDa: c.sisotoida,
      SiSoHienTai: c.sisohientai,
      TrangThai: c.trangthai,
      TenPhong: c.tenphong,
      TenGiangVien: c.tengiangvien,
    }));
  }

  return {
    MaDangKy: reg.madangky,
    MaHocVien: reg.mahocvien,
    TenHocVien: reg.tenhocvien,
    TrangThaiHocPhi: reg.trangthaihocphi,
    TrangThaiHocTap: reg.trangthaihoctap,
    DangHocLop: activeEnroll ? { MaLop: activeEnroll.malop, TenLop: activeEnroll.tenlop } : null,
    KhoaHocCanXep: targetCourse
      ? { MaKhoaHoc: targetCourse.makhoahoc, TenKhoaHoc: targetCourse.tenkhoahoc, ThuTu: targetCourse.thutu }
      : null,
    LopConCho: availableClasses,
    DaHoanThanhTatCaKhoa: !activeEnroll && !targetCourse && enrolls.length > 0,
  };
}

async function placeStudentInClass({ MaDangKy, MaLop }) {
  if (!MaDangKy || !MaLop) throw new AppError('Vui lòng chọn hồ sơ đăng ký và lớp học', 400);

  return db.withTransaction(async (client) => {
    const { rows: regRows } = await client.query(
      `SELECT dk.*, hv.MaTaiKhoan, hv.HoTen AS TenHocVien
       FROM dang_ky_lo_trinh dk
       JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
       WHERE dk.MaDangKy = $1
       FOR UPDATE`,
      [MaDangKy]
    );
    if (!regRows[0]) throw new AppError('Không tìm thấy hồ sơ đăng ký lộ trình', 404);
    const reg = regRows[0];

    if (reg.trangthaihocphi !== 'DA_DONG_DU') {
      throw new AppError('Học viên chưa hoàn tất học phí toàn lộ trình', 400);
    }
    if (['HOAN_THANH', 'THOI_HOC'].includes(reg.trangthaihoctap)) {
      throw new AppError('Hồ sơ đăng ký lộ trình đã kết thúc hoặc đã thôi học', 400);
    }

    const { rows: activeEnroll } = await client.query(
      `SELECT MaLop FROM ghi_danh WHERE MaDangKy = $1 AND TrangThai = 'DANG_HOC'`,
      [MaDangKy]
    );
    if (activeEnroll.length > 0) {
      throw new AppError('Học viên đang theo học một lớp khác trong lộ trình, chưa thể xếp lớp mới', 400);
    }

    // Khóa bản ghi lớp để kiểm tra sĩ số đồng thời an toàn
    const { rows: classRows } = await client.query(
      `SELECT MaLop, TenLop, SiSoToiDa, TrangThai FROM lop_hoc WHERE MaLop = $1 FOR UPDATE`,
      [MaLop]
    );
    if (!classRows[0] || !['SAP_MO', 'DANG_HOC'].includes(classRows[0].trangthai)) {
      throw new AppError('Lớp học không tồn tại hoặc không ở trạng thái nhận học viên', 400);
    }

    const { rows: countRows } = await client.query(
      `SELECT COUNT(*)::INT AS cnt FROM ghi_danh WHERE MaLop = $1 AND TrangThai = 'DANG_HOC'`,
      [MaLop]
    );
    if (countRows[0].cnt >= classRows[0].sisotoida) {
      throw new AppError('Lớp học đã đủ sĩ số tối đa, vui lòng chọn lớp khác', 409);
    }

    const maGhiDanh = generateId(PREFIXES.GHI_DANH);
    await client.query(
      `INSERT INTO ghi_danh (MaGhiDanh, MaDangKy, MaLop, TrangThai)
       VALUES ($1, $2, $3, 'DANG_HOC')`,
      [maGhiDanh, MaDangKy, MaLop]
    );

    await client.query(
      `UPDATE dang_ky_lo_trinh SET TrangThaiHocTap = 'DANG_HOC' WHERE MaDangKy = $1`,
      [MaDangKy]
    );

    let taiKhoanMoi = null;
    if (!reg.mataikhoan) {
      const maTaiKhoan = generateId(PREFIXES.TAI_KHOAN);
      const tenDangNhap = reg.mahocvien;
      const matKhauMacDinh = '123456';
      const hashed = await bcrypt.hash(matKhauMacDinh, 10);

      await client.query(
        `INSERT INTO tai_khoan (MaTaiKhoan, MaVaiTro, TenDangNhap, MatKhau, TrangThai)
         VALUES ($1, 'HOC_VIEN', $2, $3, 'HOAT_DONG')`,
        [maTaiKhoan, tenDangNhap, hashed]
      );
      await client.query(
        `UPDATE hoc_vien SET MaTaiKhoan = $1, NgayCapNhat = CURRENT_TIMESTAMP WHERE MaHocVien = $2`,
        [maTaiKhoan, reg.mahocvien]
      );

      taiKhoanMoi = {
        MaTaiKhoan: maTaiKhoan,
        TenDangNhap: tenDangNhap,
        MatKhauMacDinh: matKhauMacDinh,
      };
    }

    return {
      MaGhiDanh: maGhiDanh,
      MaDangKy,
      MaLop,
      TenLop: classRows[0].tenlop,
      taiKhoanMoi,
    };
  });
}

// ======================== UC22: GHI NHẬN KẾT QUẢ CUỐI LỘ TRÌNH ========================
async function recordFinalRoadmapResult(maDangKy, ketQuaTongThe) {
  const score = Number(ketQuaTongThe);
  if (ketQuaTongThe === null || ketQuaTongThe === undefined || ketQuaTongThe === '' || Number.isNaN(score) || score < 0 || score > 990) {
    throw new AppError('Điểm tổng thể phải nằm trong khoảng hợp lệ (0 - 990)', 400);
  }

  const info = await getEnrollmentPlacementInfo(maDangKy);
  if (!info.DaHoanThanhTatCaKhoa) {
    throw new AppError('Học viên chưa hoàn tất tất cả khóa học trong lộ trình', 400);
  }

  const { rows } = await db.query(
    `UPDATE dang_ky_lo_trinh
     SET KetQuaTongThe = $1, TrangThaiHocTap = 'HOAN_THANH'
     WHERE MaDangKy = $2
     RETURNING *`,
    [Math.round(score * 100) / 100, maDangKy]
  );
  return {
    MaDangKy: rows[0].madangky,
    KetQuaTongThe: Number(rows[0].ketquatongthe),
    TrangThaiHocTap: rows[0].trangthaihoctap,
  };
}

// ======================== UC23: DUYỆT ĐƠN THÔI HỌC ========================
async function listDropoutRequests({ trangThai = '' } = {}) {
  const params = [];
  let where = '';
  if (trangThai) {
    params.push(trangThai);
    where = `WHERE d.TrangThai = $1`;
  }
  const { rows } = await db.query(
    `SELECT d.*, dk.MaHocVien, dk.MaLoTrinh, dk.TrangThaiHocPhi,
            hv.HoTen AS TenHocVien, hv.SoDienThoai, lt.TenLoTrinh,
            ns.HoTen AS TenNhanSuDuyet,
            (SELECT l.TenLop FROM ghi_danh gd JOIN lop_hoc l ON l.MaLop = gd.MaLop
             WHERE gd.MaDangKy = dk.MaDangKy ORDER BY gd.NgayGhiDanh DESC LIMIT 1) AS TenLopGanNhat
     FROM don_thoi_hoc d
     JOIN dang_ky_lo_trinh dk ON dk.MaDangKy = d.MaDangKy
     JOIN hoc_vien hv ON hv.MaHocVien = dk.MaHocVien
     JOIN lo_trinh lt ON lt.MaLoTrinh = dk.MaLoTrinh
     LEFT JOIN ho_so_nhan_su ns ON ns.MaNhanSu = d.MaNhanSuDuyet
     ${where}
     ORDER BY d.NgayGui DESC, d.MaDon DESC`,
    params
  );

  return rows.map((r) => ({
    MaDon: r.madon,
    MaDangKy: r.madangky,
    MaHocVien: r.mahocvien,
    TenHocVien: r.tenhocvien,
    SoDienThoai: r.sodienthoai,
    TenLoTrinh: r.tenlotrinh,
    TenLopGanNhat: r.tenlopgannhat,
    TrangThaiHocPhi: r.trangthaihocphi,
    LyDo: r.lydo,
    NgayGui: r.ngaygui,
    MaNhanSuDuyet: r.manhansuduyet,
    TenNhanSuDuyet: r.tennhansuduyet,
    NgayDuyet: r.ngayduyet,
    TrangThai: r.trangthai,
  }));
}

async function processDropoutRequest(maDon, trangThai, maNhanSuDuyet) {
  if (!['DA_DUYET', 'TU_CHOI'].includes(trangThai)) {
    throw new AppError('Trạng thái xử lý đơn phải là DA_DUYET hoặc TU_CHOI', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT * FROM don_thoi_hoc WHERE MaDon = $1 FOR UPDATE`,
      [maDon]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy đơn thôi học', 404);
    if (rows[0].trangthai !== 'CHO_DUYET') {
      throw new AppError('Đơn thôi học này đã được xử lý trước đó', 400);
    }

    await client.query(
      `UPDATE don_thoi_hoc
       SET TrangThai = $1, MaNhanSuDuyet = $2, NgayDuyet = CURRENT_DATE
       WHERE MaDon = $3`,
      [trangThai, maNhanSuDuyet, maDon]
    );

    if (trangThai === 'DA_DUYET') {
      await client.query(
        `UPDATE ghi_danh SET TrangThai = 'DA_THOI_HOC'
         WHERE MaDangKy = $1 AND TrangThai = 'DANG_HOC'`,
        [rows[0].madangky]
      );
      await client.query(
        `UPDATE dang_ky_lo_trinh SET TrangThaiHocTap = 'THOI_HOC' WHERE MaDangKy = $1`,
        [rows[0].madangky]
      );
    }

    return { MaDon: maDon, TrangThai: trangThai };
  });
}

// ======================== UC24: THỐNG KÊ HIỆU QUẢ ĐÀO TẠO ========================
async function getTrainingStatistics({ maLoTrinh = '', maKhoaHoc = '', tuNgay = '', denNgay = '' } = {}) {
  const params = [];
  const whereClass = [`l.TrangThai <> 'DA_XOA'`];
  if (maLoTrinh) {
    params.push(maLoTrinh);
    whereClass.push(`kh.MaLoTrinh = $${params.length}`);
  }
  if (maKhoaHoc) {
    params.push(maKhoaHoc);
    whereClass.push(`l.MaKhoaHoc = $${params.length}`);
  }
  if (tuNgay) {
    params.push(tuNgay);
    whereClass.push(`l.NgayBatDau >= $${params.length}::DATE`);
  }
  if (denNgay) {
    params.push(denNgay);
    whereClass.push(`l.NgayBatDau <= $${params.length}::DATE`);
  }

  const { rows } = await db.query(
    `SELECT l.MaLop, l.TenLop, l.SiSoToiDa, l.TrangThai,
            kh.MaKhoaHoc, kh.TenKhoaHoc, lt.MaLoTrinh, lt.TenLoTrinh,
            COUNT(gd.MaGhiDanh) FILTER (WHERE gd.TrangThai IN ('DANG_HOC', 'DA_HOAN_THANH'))::INT AS SiSoThucTe,
            COUNT(kq.MaGhiDanh) FILTER (WHERE kq.KetQua = 'DAT')::INT AS SoDat,
            COUNT(kq.MaGhiDanh) FILTER (WHERE kq.KetQua IN ('DAT', 'CHUA_DAT'))::INT AS SoDaXet,
            ROUND(AVG(pdg.DiemChatLuong), 2) AS DiemHaiLongKhoa,
            ROUND(AVG(pdg.DiemGiangVien), 2) AS DiemHaiLongGV
     FROM lop_hoc l
     JOIN khoa_hoc kh ON kh.MaKhoaHoc = l.MaKhoaHoc
     JOIN lo_trinh lt ON lt.MaLoTrinh = kh.MaLoTrinh
     LEFT JOIN ghi_danh gd ON gd.MaLop = l.MaLop
     LEFT JOIN ket_qua_hoc_tap kq ON kq.MaGhiDanh = gd.MaGhiDanh
     LEFT JOIN phieu_danh_gia pdg ON pdg.MaGhiDanh = gd.MaGhiDanh
     WHERE ${whereClass.join(' AND ')}
     GROUP BY l.MaLop, kh.MaKhoaHoc, lt.MaLoTrinh
     ORDER BY lt.MaLoTrinh ASC, kh.ThuTu ASC, l.NgayBatDau DESC`,
    params
  );

  let totalCapacity = 0;
  let totalEnrolled = 0;
  let totalPassed = 0;
  let totalEvaluated = 0;
  const satScores = [];

  const chiTietLop = rows.map((r) => {
    totalCapacity += r.sisotoida;
    totalEnrolled += r.sisothucte;
    totalPassed += r.sodat;
    totalEvaluated += r.sodaxet;
    if (r.diemhailongkhoa !== null) satScores.push(Number(r.diemhailongkhoa));

    return {
      MaLop: r.malop,
      TenLop: r.tenlop,
      TenKhoaHoc: r.tenkhoahoc,
      TenLoTrinh: r.tenlotrinh,
      SiSoToiDa: r.sisotoida,
      SiSoThucTe: r.sisothucte,
      TyLeLapDay: r.sisotoida > 0 ? Math.round((r.sisothucte * 10000) / r.sisotoida) / 100 : 0,
      SoDat: r.sodat,
      SoDaXet: r.sodaxet,
      TyLeDat: r.sodaxet > 0 ? Math.round((r.sodat * 10000) / r.sodaxet) / 100 : null,
      DiemHaiLongKhoa: r.diemhailongkhoa !== null ? Number(r.diemhailongkhoa) : null,
      DiemHaiLongGV: r.diemhailonggv !== null ? Number(r.diemhailonggv) : null,
    };
  });

  return {
    TongQuan: {
      SoLop: rows.length,
      TyLeLapDayTB: totalCapacity > 0 ? Math.round((totalEnrolled * 10000) / totalCapacity) / 100 : 0,
      TyLeDatTB: totalEvaluated > 0 ? Math.round((totalPassed * 10000) / totalEvaluated) / 100 : 0,
      DiemHaiLongTB: satScores.length > 0
        ? Math.round((satScores.reduce((a, b) => a + b, 0) * 100) / satScores.length) / 100
        : 0,
    },
    ChiTietLop: chiTietLop,
  };
}

module.exports = {
  listActiveInstructors,
  listRoadmaps,
  createRoadmap,
  updateRoadmap,
  softDeleteRoadmap,
  listCourses,
  createCourse,
  updateCourse,
  softDeleteCourse,
  listRooms,
  createRoom,
  updateRoom,
  softDeleteRoom,
  listClasses,
  createClass,
  updateClass,
  softDeleteClass,
  listClassSchedules,
  markSessionLeave,
  scheduleMakeupSession,
  assignSubstituteInstructor,
  listReservations,
  receiveReservation,
  listStudents,
  createStudent,
  updateStudent,
  softDeleteStudent,
  listPlacementTests,
  suggestCoursesForPlacement,
  createPlacementTest,
  listEnrollments,
  previewEnrollment,
  createEnrollment,
  getEnrollmentPlacementInfo,
  placeStudentInClass,
  recordFinalRoadmapResult,
  listDropoutRequests,
  processDropoutRequest,
  getTrainingStatistics,
};
