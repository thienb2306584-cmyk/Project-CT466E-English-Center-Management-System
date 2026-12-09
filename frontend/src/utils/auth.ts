export type RoleCode = 'DAO_TAO' | 'KE_TOAN' | 'NHAN_SU' | 'GIANG_VIEN' | 'HOC_VIEN'

export interface AuthUser {
  MaTaiKhoan: string
  MaVaiTro: RoleCode
  TenVaiTro: string
  TenDangNhap: string
  MaNhanSu: string | null
  MaHocVien: string | null
  HoTen: string
}

export const ROLE_LABELS: Record<string, string> = {
  DAO_TAO: 'Đào tạo',
  KE_TOAN: 'Kế toán',
  NHAN_SU: 'Nhân sự',
  GIANG_VIEN: 'Giảng viên',
  HOC_VIEN: 'Học viên',
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function clearAuthSession(): void {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export function isTokenValid(): boolean {
  const token = localStorage.getItem('token')
  if (!token) return false
  try {
    const payloadBase64 = token.split('.')[1]
    if (!payloadBase64) return false
    const payload = JSON.parse(atob(payloadBase64))
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      clearAuthSession()
      return false
    }
    return true
  } catch {
    clearAuthSession()
    return false
  }
}

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const str = String(value).slice(0, 10)
  const parts = str.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return str
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString('vi-VN')
}

export function extractErrorMessage(err: any, fallback = 'Đã xảy ra lỗi, vui lòng thử lại'): string {
  return err?.response?.data?.message || err?.response?.data?.msg || err?.message || fallback
}
