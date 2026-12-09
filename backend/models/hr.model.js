const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { AppError } = require('../utils/response');
const { generateId, PREFIXES } = require('../utils/idGenerator');
const { runInstructorKMeans } = require('../utils/kmeans');

function mapStaffRow(r) {
  return {
    MaNhanSu: r.manhansu,
    MaTaiKhoan: r.mataikhoan,
    TenDangNhap: r.tendangnhap || null,
    MaVaiTro: r.mavaitro || null,
    TenVaiTro: r.tenvaitro || null,
    TrangThaiTaiKhoan: r.trangthaitaikhoan || null,
    HoTen: r.hoten,
    NgaySinh: r.ngaysinh,
    GioiTinh: r.gioitinh,
    SoDienThoai: r.sodienthoai,
    Email: r.email,
    ChuyenMon: r.chuyenmon,
    TrinhDo: r.trinhdo,
    NgayVaoLam: r.ngayvaolam,
    TrangThai: r.trangthai,
    NgayCapNhat: r.ngaycapnhat,
  };
}

// ======================== UC07: QUẢN LÝ HỒ SƠ NHÂN SỰ ========================
async function listStaff({ search = '', trangThai = '' } = {}) {
  const params = [];
  const where = [`ns.TrangThai <> 'DA_XOA'`];

  if (trangThai) {
    params.push(trangThai);
    where.push(`ns.TrangThai = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(ns.HoTen ILIKE $${idx} OR ns.MaNhanSu ILIKE $${idx} OR ns.SoDienThoai ILIKE $${idx} OR ns.Email ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT ns.*, tk.TenDangNhap, tk.MaVaiTro, tk.TrangThai AS TrangThaiTaiKhoan, vt.TenVaiTro
     FROM ho_so_nhan_su ns
     LEFT JOIN tai_khoan tk ON tk.MaTaiKhoan = ns.MaTaiKhoan
     LEFT JOIN vai_tro vt ON vt.MaVaiTro = tk.MaVaiTro
     WHERE ${where.join(' AND ')}
     ORDER BY ns.NgayCapNhat DESC, ns.MaNhanSu ASC`,
    params
  );
  return rows.map(mapStaffRow);
}

async function createStaff(data) {
  const { HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, ChuyenMon, TrinhDo, NgayVaoLam } = data;
  if (!HoTen || !String(HoTen).trim()) throw new AppError('Vui lòng nhập họ tên nhân sự', 400);
  if (!SoDienThoai || !/^(0|\+84)[0-9]{8,10}$/.test(String(SoDienThoai).trim())) {
    throw new AppError('Số điện thoại không hợp lệ', 400);
  }
  if (!Email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(Email).trim())) {
    throw new AppError('Email không hợp lệ', 400);
  }

  const dup = await db.query(
    `SELECT 1 FROM ho_so_nhan_su WHERE LOWER(Email) = LOWER($1)`,
    [Email.trim()]
  );
  if (dup.rows.length > 0) {
    throw new AppError('Email này đã tồn tại trong hồ sơ nhân sự', 409);
  }

  const maNhanSu = generateId(PREFIXES.NHAN_SU);
  const { rows } = await db.query(
    `INSERT INTO ho_so_nhan_su
       (MaNhanSu, MaTaiKhoan, HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, ChuyenMon, TrinhDo, NgayVaoLam, TrangThai)
     VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::DATE, CURRENT_DATE), 'DANG_LAM_VIEC')
     RETURNING *`,
    [
      maNhanSu,
      HoTen.trim(),
      NgaySinh || null,
      GioiTinh || null,
      SoDienThoai.trim(),
      Email.trim(),
      ChuyenMon ? ChuyenMon.trim() : null,
      TrinhDo ? TrinhDo.trim() : null,
      NgayVaoLam || null,
    ]
  );
  return mapStaffRow(rows[0]);
}

async function checkActiveInstructorClasses(client, maNhanSu) {
  const { rows } = await client.query(
    `SELECT l.MaLop, l.TenLop
     FROM lop_hoc l
     WHERE l.TrangThai IN ('SAP_MO', 'DANG_HOC')
       AND (l.MaGiangVien = $1 OR EXISTS (
         SELECT 1 FROM lich_hoc lh WHERE lh.MaLop = l.MaLop AND lh.MaGiangVienDay = $1 AND lh.LoaiBuoi <> 'BAO_NGHI'
       ))`,
    [maNhanSu]
  );
  return rows;
}

async function updateStaff(maNhanSu, data) {
  const { HoTen, NgaySinh, GioiTinh, SoDienThoai, Email, ChuyenMon, TrinhDo, NgayVaoLam, TrangThai } = data;
  if (!HoTen || !String(HoTen).trim()) throw new AppError('Họ tên không được để trống', 400);
  if (!SoDienThoai || !/^(0|\+84)[0-9]{8,10}$/.test(String(SoDienThoai).trim())) {
    throw new AppError('Số điện thoại không hợp lệ', 400);
  }
  if (!Email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(Email).trim())) {
    throw new AppError('Email không hợp lệ', 400);
  }

  const existing = await db.query(
    `SELECT * FROM ho_so_nhan_su WHERE MaNhanSu = $1 AND TrangThai <> 'DA_XOA'`,
    [maNhanSu]
  );
  if (!existing.rows[0]) throw new AppError('Không tìm thấy hồ sơ nhân sự', 404);

  const dup = await db.query(
    `SELECT 1 FROM ho_so_nhan_su WHERE LOWER(Email) = LOWER($1) AND MaNhanSu <> $2`,
    [Email.trim(), maNhanSu]
  );
  if (dup.rows.length > 0) throw new AppError('Email đã tồn tại ở nhân sự khác', 409);

  if (TrangThai === 'DA_NGHI_VIEC') {
    const activeClasses = await checkActiveInstructorClasses(db, maNhanSu);
    if (activeClasses.length > 0) {
      throw new AppError(
        `Giảng viên đang phụ trách lớp chưa kết thúc (${activeClasses.map((c) => c.tenlop).join(', ')}). Vui lòng đổi giảng viên phụ trách trước.`,
        400
      );
    }
  }

  const { rows } = await db.query(
    `UPDATE ho_so_nhan_su
     SET HoTen = $1, NgaySinh = $2, GioiTinh = $3, SoDienThoai = $4, Email = $5,
         ChuyenMon = $6, TrinhDo = $7, NgayVaoLam = COALESCE($8::DATE, NgayVaoLam),
         TrangThai = COALESCE($9, TrangThai), NgayCapNhat = CURRENT_TIMESTAMP
     WHERE MaNhanSu = $10
     RETURNING *`,
    [
      HoTen.trim(),
      NgaySinh || null,
      GioiTinh || null,
      SoDienThoai.trim(),
      Email.trim(),
      ChuyenMon ? ChuyenMon.trim() : null,
      TrinhDo ? TrinhDo.trim() : null,
      NgayVaoLam || null,
      TrangThai || null,
      maNhanSu,
    ]
  );
  return mapStaffRow(rows[0]);
}

async function softDeleteStaff(maNhanSu, lyDo, maTaiKhoanThucHien) {
  if (!lyDo || !String(lyDo).trim()) {
    throw new AppError('Vui lòng nhập lý do xóa mềm hồ sơ nhân sự', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT * FROM ho_so_nhan_su WHERE MaNhanSu = $1 AND TrangThai <> 'DA_XOA'`,
      [maNhanSu]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy hồ sơ nhân sự', 404);

    const activeClasses = await checkActiveInstructorClasses(client, maNhanSu);
    if (activeClasses.length > 0) {
      throw new AppError(
        `Giảng viên đang phụ trách lớp chưa kết thúc (${activeClasses.map((c) => c.tenlop).join(', ')}). Vui lòng đổi giảng viên phụ trách trước.`,
        400
      );
    }

    await client.query(
      `UPDATE ho_so_nhan_su SET TrangThai = 'DA_XOA', NgayCapNhat = CURRENT_TIMESTAMP WHERE MaNhanSu = $1`,
      [maNhanSu]
    );

    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'XOA_MEM', 'ho_so_nhan_su', $2, $3)`,
      [maTaiKhoanThucHien, maNhanSu, lyDo.trim()]
    );
  });
}

// ======================== UC08: QUẢN LÝ TÀI KHOẢN ========================
async function listAccounts({ search = '', maVaiTro = '', trangThai = '' } = {}) {
  const params = [];
  const where = [`tk.TrangThai <> 'DA_XOA'`];

  if (maVaiTro) {
    params.push(maVaiTro);
    where.push(`tk.MaVaiTro = $${params.length}`);
  }
  if (trangThai) {
    params.push(trangThai);
    where.push(`tk.TrangThai = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(tk.TenDangNhap ILIKE $${idx} OR ns.HoTen ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR tk.MaTaiKhoan ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT tk.MaTaiKhoan, tk.MaVaiTro, vt.TenVaiTro, tk.TenDangNhap, tk.TrangThai, tk.NgayTao, tk.NgayCapNhat,
            ns.MaNhanSu, ns.HoTen AS TenNhanSu, ns.Email AS EmailNhanSu,
            hv.MaHocVien, hv.HoTen AS TenHocVien, hv.Email AS EmailHocVien
     FROM tai_khoan tk
     JOIN vai_tro vt ON vt.MaVaiTro = tk.MaVaiTro
     LEFT JOIN ho_so_nhan_su ns ON ns.MaTaiKhoan = tk.MaTaiKhoan
     LEFT JOIN hoc_vien hv ON hv.MaTaiKhoan = tk.MaTaiKhoan
     WHERE ${where.join(' AND ')}
     ORDER BY tk.NgayTao DESC`,
    params
  );

  return rows.map((r) => ({
    MaTaiKhoan: r.mataikhoan,
    MaVaiTro: r.mavaitro,
    TenVaiTro: r.tenvaitro,
    TenDangNhap: r.tendangnhap,
    TrangThai: r.trangthai,
    NgayTao: r.ngaytao,
    NgayCapNhat: r.ngaycapnhat,
    MaNhanSu: r.manhansu,
    MaHocVien: r.mahocvien,
    HoTen: r.tennhansu || r.tenhocvien || 'Chưa liên kết',
    Email: r.emailnhansu || r.emailhocvien || null,
  }));
}

async function listStaffWithoutAccount() {
  const { rows } = await db.query(
    `SELECT MaNhanSu, HoTen, Email, ChuyenMon
     FROM ho_so_nhan_su
     WHERE MaTaiKhoan IS NULL AND TrangThai = 'DANG_LAM_VIEC'
     ORDER BY HoTen ASC`
  );
  return rows.map((r) => ({
    MaNhanSu: r.manhansu,
    HoTen: r.hoten,
    Email: r.email,
    ChuyenMon: r.chuyenmon,
  }));
}

async function createStaffAccount({ MaNhanSu, TenDangNhap, MatKhau, MaVaiTro }) {
  const allowedRoles = ['DAO_TAO', 'KE_TOAN', 'NHAN_SU', 'GIANG_VIEN'];
  if (!MaNhanSu) throw new AppError('Vui lòng chọn hồ sơ nhân sự', 400);
  if (!TenDangNhap || !String(TenDangNhap).trim()) throw new AppError('Vui lòng nhập tên đăng nhập', 400);
  if (!MatKhau || String(MatKhau).length < 6) throw new AppError('Mật khẩu ban đầu phải có ít nhất 6 ký tự', 400);
  if (!allowedRoles.includes(MaVaiTro)) throw new AppError('Vai trò nhân sự không hợp lệ', 400);

  const username = String(TenDangNhap).trim();

  return db.withTransaction(async (client) => {
    const { rows: staffRows } = await client.query(
      `SELECT MaNhanSu, MaTaiKhoan, HoTen, TrangThai FROM ho_so_nhan_su WHERE MaNhanSu = $1 FOR UPDATE`,
      [MaNhanSu]
    );
    if (!staffRows[0]) throw new AppError('Không tìm thấy hồ sơ nhân sự', 404);
    if (staffRows[0].trangthai !== 'DANG_LAM_VIEC') {
      throw new AppError('Chỉ cấp tài khoản cho nhân sự đang làm việc', 400);
    }
    if (staffRows[0].mataikhoan) {
      throw new AppError('Nhân sự này đã được cấp tài khoản', 400);
    }

    const { rows: dup } = await client.query(
      `SELECT 1 FROM tai_khoan WHERE TenDangNhap = $1 AND TrangThai <> 'DA_XOA'`,
      [username]
    );
    if (dup.length > 0) {
      throw new AppError('Tên đăng nhập đã tồn tại trong hệ thống', 409);
    }

    const maTaiKhoan = generateId(PREFIXES.TAI_KHOAN);
    const hashed = await bcrypt.hash(MatKhau, 10);

    await client.query(
      `INSERT INTO tai_khoan (MaTaiKhoan, MaVaiTro, TenDangNhap, MatKhau, TrangThai)
       VALUES ($1, $2, $3, $4, 'HOAT_DONG')`,
      [maTaiKhoan, MaVaiTro, username, hashed]
    );

    await client.query(
      `UPDATE ho_so_nhan_su SET MaTaiKhoan = $1, NgayCapNhat = CURRENT_TIMESTAMP WHERE MaNhanSu = $2`,
      [maTaiKhoan, MaNhanSu]
    );

    return {
      MaTaiKhoan: maTaiKhoan,
      MaNhanSu,
      HoTen: staffRows[0].hoten,
      TenDangNhap: username,
      MaVaiTro,
      TrangThai: 'HOAT_DONG',
    };
  });
}

async function toggleAccountStatus(maTaiKhoan, trangThaiMoi, lyDo, maTaiKhoanThucHien) {
  if (!['HOAT_DONG', 'DA_KHOA'].includes(trangThaiMoi)) {
    throw new AppError('Trạng thái tài khoản không hợp lệ', 400);
  }
  if (!lyDo || !String(lyDo).trim()) {
    throw new AppError('Vui lòng nhập lý do khóa hoặc mở khóa tài khoản', 400);
  }
  if (maTaiKhoan === maTaiKhoanThucHien && trangThaiMoi === 'DA_KHOA') {
    throw new AppError('Không thể tự khóa tài khoản đang đăng nhập', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT MaTaiKhoan, TenDangNhap, TrangThai FROM tai_khoan WHERE MaTaiKhoan = $1 AND TrangThai <> 'DA_XOA'`,
      [maTaiKhoan]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy tài khoản', 404);

    await client.query(
      `UPDATE tai_khoan SET TrangThai = $1, NgayCapNhat = CURRENT_TIMESTAMP WHERE MaTaiKhoan = $2`,
      [trangThaiMoi, maTaiKhoan]
    );

    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'KHOA_TAI_KHOAN', 'tai_khoan', $2, $3)`,
      [maTaiKhoanThucHien, maTaiKhoan, `${trangThaiMoi === 'DA_KHOA' ? 'Khóa' : 'Mở khóa'}: ${lyDo.trim()}`]
    );

    return { MaTaiKhoan: maTaiKhoan, TrangThai: trangThaiMoi };
  });
}

// ======================== UC09: QUẢN LÝ CẤU HÌNH HỆ THỐNG ========================
async function listConfigs() {
  const { rows } = await db.query(
    `SELECT MaCauHinh, GiaTri, MoTa, NgayCapNhat FROM cau_hinh_he_thong ORDER BY MaCauHinh ASC`
  );
  return rows.map((r) => ({
    MaCauHinh: r.macauhinh,
    GiaTri: r.giatri,
    MoTa: r.mota,
    NgayCapNhat: r.ngaycapnhat,
  }));
}

async function updateConfig(maCauHinh, giaTri, lyDo, maTaiKhoanThucHien) {
  if (giaTri === undefined || giaTri === null || String(giaTri).trim() === '') {
    throw new AppError('Vui lòng nhập giá trị cấu hình mới', 400);
  }
  if (!lyDo || !String(lyDo).trim()) {
    throw new AppError('Vui lòng nhập lý do thay đổi cấu hình', 400);
  }

  const numVal = Number(giaTri);
  if (Number.isNaN(numVal)) {
    throw new AppError('Giá trị cấu hình phải là định dạng số hợp lệ', 400);
  }
  if (maCauHinh === 'HAN_GIU_CHO_NGAY' && (!Number.isInteger(numVal) || numVal < 1 || numVal > 365)) {
    throw new AppError('Hạn giữ chỗ phải là số nguyên từ 1 đến 365 ngày', 400);
  }
  if (maCauHinh === 'SO_CUM_KMEANS' && (!Number.isInteger(numVal) || numVal < 2 || numVal > 10)) {
    throw new AppError('Số cụm K-means phải là số nguyên từ 2 đến 10', 400);
  }
  if (maCauHinh === 'TY_LE_HOAN_PHI' && (numVal < 0 || numVal > 100)) {
    throw new AppError('Tỷ lệ hoàn phí phải nằm trong khoảng 0 đến 100 (%)', 400);
  }

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE cau_hinh_he_thong
       SET GiaTri = $1, NgayCapNhat = CURRENT_TIMESTAMP
       WHERE MaCauHinh = $2
       RETURNING MaCauHinh, GiaTri, MoTa, NgayCapNhat`,
      [String(numVal), maCauHinh]
    );
    if (!rows[0]) throw new AppError('Không tìm thấy tham số cấu hình', 404);

    await client.query(
      `INSERT INTO nhat_ky_he_thong (MaTaiKhoan, HanhDong, BangTacDong, MaBanGhi, LyDo)
       VALUES ($1, 'CAP_NHAT_CAU_HINH', 'cau_hinh_he_thong', $2, $3)`,
      [maTaiKhoanThucHien, maCauHinh, `Cập nhật thành ${numVal}: ${lyDo.trim()}`]
    );

    return {
      MaCauHinh: rows[0].macauhinh,
      GiaTri: rows[0].giatri,
      MoTa: rows[0].mota,
      NgayCapNhat: rows[0].ngaycapnhat,
    };
  });
}

// ======================== UC10: TRA CỨU NHẬT KÝ HỆ THỐNG ========================
async function listAuditLogs({ search = '', hanhDong = '', bangTacDong = '', tuNgay = '', denNgay = '' } = {}) {
  const params = [];
  const where = ['1=1'];

  if (hanhDong) {
    params.push(hanhDong);
    where.push(`nk.HanhDong = $${params.length}`);
  }
  if (bangTacDong) {
    params.push(bangTacDong);
    where.push(`nk.BangTacDong = $${params.length}`);
  }
  if (tuNgay) {
    params.push(tuNgay);
    where.push(`nk.ThoiGian::DATE >= $${params.length}::DATE`);
  }
  if (denNgay) {
    params.push(denNgay);
    where.push(`nk.ThoiGian::DATE <= $${params.length}::DATE`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(nk.MaBanGhi ILIKE $${idx} OR nk.LyDo ILIKE $${idx} OR COALESCE(tk.TenDangNhap, '') ILIKE $${idx})`);
  }

  const { rows } = await db.query(
    `SELECT nk.MaNhatKy, nk.MaTaiKhoan, tk.TenDangNhap, ns.HoTen AS NguoiThucHien,
            nk.HanhDong, nk.BangTacDong, nk.MaBanGhi, nk.LyDo, nk.ThoiGian
     FROM nhat_ky_he_thong nk
     LEFT JOIN tai_khoan tk ON tk.MaTaiKhoan = nk.MaTaiKhoan
     LEFT JOIN ho_so_nhan_su ns ON ns.MaTaiKhoan = nk.MaTaiKhoan
     WHERE ${where.join(' AND ')}
     ORDER BY nk.ThoiGian DESC, nk.MaNhatKy DESC
     LIMIT 300`,
    params
  );

  return rows.map((r) => ({
    MaNhatKy: r.manhatky,
    MaTaiKhoan: r.mataikhoan,
    TenDangNhap: r.tendangnhap || 'Hệ thống',
    NguoiThucHien: r.nguoithuchien || r.tendangnhap || 'Hệ thống',
    HanhDong: r.hanhdong,
    BangTacDong: r.bangtacdong,
    MaBanGhi: r.mabanghi,
    LyDo: r.lydo,
    ThoiGian: r.thoigian,
  }));
}

// ======================== UC11: ĐÁNH GIÁ & PHÂN NHÓM GIẢNG VIÊN (K-MEANS) ========================
async function getSavedInstructorEvaluations() {
  const { rows } = await db.query(
    `SELECT pn.MaPhanNhom, pn.MaGiangVien, ns.HoTen AS TenGiangVien, ns.ChuyenMon,
            pn.MaNhanSuThucHien, th.HoTen AS NguoiThucHien,
            pn.NgayDanhGia, pn.DiemDanhGiaTB, pn.TyLeChuyenCan, pn.TyLeHoanThanh, pn.KetQua
     FROM phan_nhom_giang_vien pn
     JOIN ho_so_nhan_su ns ON ns.MaNhanSu = pn.MaGiangVien
     LEFT JOIN ho_so_nhan_su th ON th.MaNhanSu = pn.MaNhanSuThucHien
     ORDER BY pn.NgayDanhGia DESC, pn.DiemDanhGiaTB DESC`
  );
  return rows.map((r) => ({
    MaPhanNhom: r.maphannhom,
    MaGiangVien: r.magiangvien,
    TenGiangVien: r.tengiangvien,
    ChuyenMon: r.chuyenmon,
    MaNhanSuThucHien: r.manhansuthuchien,
    NguoiThucHien: r.nguoithuchien,
    NgayDanhGia: r.ngaydanhgia,
    DiemDanhGiaTB: Number(r.diemdanhgiatb),
    TyLeChuyenCan: Number(r.tylechuyencan),
    TyLeHoanThanh: Number(r.tylehoanthanh),
    KetQua: r.ketqua,
  }));
}

async function runInstructorClustering({ tuNgay = '', denNgay = '' }, maNhanSuThucHien) {
  const { rows: cfgRows } = await db.query(
    `SELECT GiaTri FROM cau_hinh_he_thong WHERE MaCauHinh = 'SO_CUM_KMEANS'`
  );
  const k = Math.max(2, parseInt(cfgRows[0]?.giatri || '3', 10) || 3);

  const dateFilterEval = [];
  const dateFilterAtt = [];
  const params = [];

  if (tuNgay) {
    params.push(tuNgay);
    dateFilterEval.push(`pdg.NgayGui::DATE >= $${params.length}::DATE`);
    dateFilterAtt.push(`lh.NgayHoc >= $${params.length}::DATE`);
  }
  if (denNgay) {
    params.push(denNgay);
    dateFilterEval.push(`pdg.NgayGui::DATE <= $${params.length}::DATE`);
    dateFilterAtt.push(`lh.NgayHoc <= $${params.length}::DATE`);
  }

  const evalWhere = dateFilterEval.length ? `AND ${dateFilterEval.join(' AND ')}` : '';
  const attWhere = dateFilterAtt.length ? `AND ${dateFilterAtt.join(' AND ')}` : '';

  const { rows: metrics } = await db.query(
    `WITH gv_list AS (
       SELECT ns.MaNhanSu, ns.HoTen, ns.ChuyenMon
       FROM ho_so_nhan_su ns
       JOIN tai_khoan tk ON tk.MaTaiKhoan = ns.MaTaiKhoan
       WHERE tk.MaVaiTro = 'GIANG_VIEN' AND ns.TrangThai = 'DANG_LAM_VIEC'
     ),
     eval_stats AS (
       SELECT l.MaGiangVien,
              ROUND(AVG(pdg.DiemGiangVien), 2) AS DiemDanhGiaTB,
              COUNT(pdg.MaDanhGia)::INT AS SoPhieu
       FROM phieu_danh_gia pdg
       JOIN ghi_danh gd ON gd.MaGhiDanh = pdg.MaGhiDanh
       JOIN lop_hoc l ON l.MaLop = gd.MaLop
       WHERE 1=1 ${evalWhere}
       GROUP BY l.MaGiangVien
     ),
     att_stats AS (
       SELECT lh.MaGiangVienDay AS MaGiangVien,
              ROUND(
                COUNT(*) FILTER (WHERE dd.TrangThai IN ('CO_MAT', 'DI_TRE')) * 100.0 / NULLIF(COUNT(*), 0),
                2
              ) AS TyLeChuyenCan
       FROM diem_danh dd
       JOIN lich_hoc lh ON lh.MaLichHoc = dd.MaLichHoc
       WHERE 1=1 ${attWhere}
       GROUP BY lh.MaGiangVienDay
     ),
     comp_stats AS (
       SELECT l.MaGiangVien,
              ROUND(
                COUNT(*) FILTER (WHERE gd.TrangThai <> 'DA_THOI_HOC') * 100.0 / NULLIF(COUNT(*), 0),
                2
              ) AS TyLeHoanThanh
       FROM ghi_danh gd
       JOIN lop_hoc l ON l.MaLop = gd.MaLop
       GROUP BY l.MaGiangVien
     )
     SELECT g.MaNhanSu, g.HoTen, g.ChuyenMon,
            es.DiemDanhGiaTB,
            es.SoPhieu,
            COALESCE(ats.TyLeChuyenCan, 100.00) AS TyLeChuyenCan,
            COALESCE(cs.TyLeHoanThanh, 100.00) AS TyLeHoanThanh
     FROM gv_list g
     JOIN eval_stats es ON es.MaGiangVien = g.MaNhanSu
     LEFT JOIN att_stats ats ON ats.MaGiangVien = g.MaNhanSu
     LEFT JOIN comp_stats cs ON cs.MaGiangVien = g.MaNhanSu
     ORDER BY g.MaNhanSu ASC`,
    params
  );

  if (metrics.length < k) {
    throw new AppError(
      `Không đủ mẫu dữ liệu giảng viên để phân ${k} cụm (hiện có ${metrics.length} giảng viên có dữ liệu đánh giá)`,
      400
    );
  }

  const input = metrics.map((m) => ({
    MaGiangVien: m.manhansu,
    TenGiangVien: m.hoten,
    ChuyenMon: m.chuyenmon,
    SoPhieuDanhGia: m.sophieu,
    DiemDanhGiaTB: Number(m.diemdanhgiatb),
    TyLeChuyenCan: Number(m.tylechuyencan),
    TyLeHoanThanh: Number(m.tylehoanthanh),
  }));

  const clustered = runInstructorKMeans(input, k);

  await db.withTransaction(async (client) => {
    for (const item of clustered) {
      await client.query(
        `INSERT INTO phan_nhom_giang_vien
           (MaGiangVien, MaNhanSuThucHien, NgayDanhGia, DiemDanhGiaTB, TyLeChuyenCan, TyLeHoanThanh, KetQua)
         VALUES ($1, $2, CURRENT_DATE, $3, $4, $5, $6)
         ON CONFLICT (MaGiangVien, NgayDanhGia)
         DO UPDATE SET
           MaNhanSuThucHien = EXCLUDED.MaNhanSuThucHien,
           DiemDanhGiaTB = EXCLUDED.DiemDanhGiaTB,
           TyLeChuyenCan = EXCLUDED.TyLeChuyenCan,
           TyLeHoanThanh = EXCLUDED.TyLeHoanThanh,
           KetQua = EXCLUDED.KetQua`,
        [
          item.MaGiangVien,
          maNhanSuThucHien,
          item.DiemDanhGiaTB,
          item.TyLeChuyenCan,
          item.TyLeHoanThanh,
          item.KetQua,
        ]
      );
    }
  });

  return {
    SoCum: k,
    KetQuaPhanNhom: clustered,
  };
}

module.exports = {
  listStaff,
  createStaff,
  updateStaff,
  softDeleteStaff,
  listAccounts,
  listStaffWithoutAccount,
  createStaffAccount,
  toggleAccountStatus,
  listConfigs,
  updateConfig,
  listAuditLogs,
  getSavedInstructorEvaluations,
  runInstructorClustering,
};
