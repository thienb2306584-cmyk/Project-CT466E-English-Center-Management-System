import type { RoleCode } from '../../utils/auth'

export interface INavigationRoute {
  name: string
  displayName: string
  meta: { icon: string; roles?: RoleCode[] }
  children?: INavigationRoute[]
}

export default {
  root: {
    name: 'dashboard',
    displayName: 'Tổng quan',
  },
  routes: [
    {
      name: 'dashboard',
      displayName: 'Bảng điều khiển',
      meta: { icon: 'dashboard' },
    },
    {
      name: 'dao-tao-group',
      displayName: 'Đào tạo & Học vụ',
      meta: { icon: 'school', roles: ['DAO_TAO'] },
      children: [
        {
          name: 'training-roadmaps',
          displayName: 'Lộ trình & Khóa học',
          meta: { icon: 'menu_book', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-rooms',
          displayName: 'Phòng học',
          meta: { icon: 'meeting_room', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-classes',
          displayName: 'Lớp học & Lịch học',
          meta: { icon: 'calendar_month', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-admissions',
          displayName: 'Giữ chỗ & Đầu vào',
          meta: { icon: 'assignment_ind', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-enrollments',
          displayName: 'Đăng ký & Xếp lớp',
          meta: { icon: 'how_to_reg', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-dropouts',
          displayName: 'Duyệt đơn thôi học',
          meta: { icon: 'rule', roles: ['DAO_TAO'] },
        },
        {
          name: 'training-statistics',
          displayName: 'Thống kê đào tạo',
          meta: { icon: 'bar_chart', roles: ['DAO_TAO'] },
        },
      ],
    },
    {
      name: 'tai-chinh-group',
      displayName: 'Tài chính - Kế toán',
      meta: { icon: 'payments', roles: ['KE_TOAN'] },
      children: [
        {
          name: 'finance-collect',
          displayName: 'Thu học phí',
          meta: { icon: 'receipt_long', roles: ['KE_TOAN'] },
        },
        {
          name: 'finance-refund',
          displayName: 'Hoàn phí & Điều chỉnh',
          meta: { icon: 'currency_exchange', roles: ['KE_TOAN'] },
        },
        {
          name: 'finance-revenue',
          displayName: 'Doanh thu & Xuất Excel',
          meta: { icon: 'trending_up', roles: ['KE_TOAN'] },
        },
      ],
    },
    {
      name: 'nhan-su-group',
      displayName: 'Nhân sự & Hệ thống',
      meta: { icon: 'manage_accounts', roles: ['NHAN_SU'] },
      children: [
        {
          name: 'hr-staff',
          displayName: 'Hồ sơ nhân sự',
          meta: { icon: 'badge', roles: ['NHAN_SU'] },
        },
        {
          name: 'hr-accounts',
          displayName: 'Quản lý tài khoản',
          meta: { icon: 'admin_panel_settings', roles: ['NHAN_SU'] },
        },
        {
          name: 'hr-configs',
          displayName: 'Cấu hình hệ thống',
          meta: { icon: 'tune', roles: ['NHAN_SU'] },
        },
        {
          name: 'hr-audit-logs',
          displayName: 'Nhật ký hệ thống',
          meta: { icon: 'history', roles: ['NHAN_SU'] },
        },
        {
          name: 'hr-evaluation',
          displayName: 'Xếp loại giảng viên',
          meta: { icon: 'analytics', roles: ['NHAN_SU'] },
        },
      ],
    },
    {
      name: 'giang-vien-group',
      displayName: 'Cổng Giảng viên',
      meta: { icon: 'co_present', roles: ['GIANG_VIEN'] },
      children: [
        {
          name: 'instructor-classes',
          displayName: 'Lớp dạy, Điểm danh & Điểm',
          meta: { icon: 'fact_check', roles: ['GIANG_VIEN'] },
        },
      ],
    },
    {
      name: 'hoc-vien-group',
      displayName: 'Cổng Học viên',
      meta: { icon: 'auto_stories', roles: ['HOC_VIEN'] },
      children: [
        {
          name: 'student-learning',
          displayName: 'Học tập & Học phí',
          meta: { icon: 'school', roles: ['HOC_VIEN'] },
        },
        {
          name: 'student-evaluations',
          displayName: 'Đánh giá giảng dạy',
          meta: { icon: 'star_rate', roles: ['HOC_VIEN'] },
        },
        {
          name: 'student-dropout',
          displayName: 'Đơn xin thôi học',
          meta: { icon: 'outgoing_mail', roles: ['HOC_VIEN'] },
        },
      ],
    },
    {
      name: 'profile',
      displayName: 'Thông tin cá nhân',
      meta: { icon: 'account_circle' },
    },
  ] as INavigationRoute[],
}
