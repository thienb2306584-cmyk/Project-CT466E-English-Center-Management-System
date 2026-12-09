import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AuthLayout from '../layouts/AuthLayout.vue'
import AppLayout from '../layouts/AppLayout.vue'
import { getStoredUser, isTokenValid, type RoleCode } from '../utils/auth'

const routes: Array<RouteRecordRaw> = [
  {
    name: 'public-home',
    path: '/',
    component: () => import('../pages/public/PublicHomePage.vue'),
    meta: { requiresAuth: false, title: 'Trang chủ công khai' },
  },
  {
    path: '/auth',
    component: AuthLayout,
    meta: { requiresAuth: false },
    children: [
      {
        name: 'login',
        path: 'login',
        component: () => import('../pages/auth/Login.vue'),
      },
      {
        path: '',
        redirect: { name: 'login' },
      },
    ],
  },
  {
    name: 'portal',
    path: '/portal',
    component: AppLayout,
    redirect: { name: 'dashboard' },
    meta: { requiresAuth: true },
    children: [
      {
        name: 'dashboard',
        path: 'dashboard',
        component: () => import('../pages/admin/dashboard/Dashboard.vue'),
        meta: { title: 'Bảng điều khiển' },
      },
      {
        name: 'profile',
        path: 'profile',
        component: () => import('../pages/common/ProfilePage.vue'),
        meta: { title: 'Thông tin cá nhân & Mật khẩu' },
      },
      // NHAN_SU (UC07-UC11)
      {
        name: 'hr-staff',
        path: 'hr/staff',
        component: () => import('../pages/hr/StaffPage.vue'),
        meta: { roles: ['NHAN_SU'] as RoleCode[], title: 'Hồ sơ nhân sự' },
      },
      {
        name: 'hr-accounts',
        path: 'hr/accounts',
        component: () => import('../pages/hr/AccountPage.vue'),
        meta: { roles: ['NHAN_SU'] as RoleCode[], title: 'Quản lý tài khoản' },
      },
      {
        name: 'hr-configs',
        path: 'hr/configs',
        component: () => import('../pages/hr/ConfigPage.vue'),
        meta: { roles: ['NHAN_SU'] as RoleCode[], title: 'Cấu hình hệ thống' },
      },
      {
        name: 'hr-audit-logs',
        path: 'hr/audit-logs',
        component: () => import('../pages/hr/AuditLogPage.vue'),
        meta: { roles: ['NHAN_SU'] as RoleCode[], title: 'Nhật ký hệ thống' },
      },
      {
        name: 'hr-evaluation',
        path: 'hr/evaluation',
        component: () => import('../pages/hr/EvaluationPage.vue'),
        meta: { roles: ['NHAN_SU'] as RoleCode[], title: 'Phân nhóm giảng viên K-means' },
      },
      // DAO_TAO (UC12-UC24)
      {
        name: 'training-roadmaps',
        path: 'training/roadmaps',
        component: () => import('../pages/training/RoadmapsCoursesPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Lộ trình & Khóa học' },
      },
      {
        name: 'training-rooms',
        path: 'training/rooms',
        component: () => import('../pages/training/RoomsPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Phòng học' },
      },
      {
        name: 'training-classes',
        path: 'training/classes',
        component: () => import('../pages/training/ClassesSchedulesPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Lớp học & Buổi học' },
      },
      {
        name: 'training-admissions',
        path: 'training/admissions',
        component: () => import('../pages/training/AdmissionsPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Giữ chỗ, Học viên & Đầu vào' },
      },
      {
        name: 'training-enrollments',
        path: 'training/enrollments',
        component: () => import('../pages/training/EnrollmentsPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Đăng ký lộ trình & Xếp lớp' },
      },
      {
        name: 'training-dropouts',
        path: 'training/dropouts',
        component: () => import('../pages/training/DropoutsPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Duyệt đơn thôi học' },
      },
      {
        name: 'training-statistics',
        path: 'training/statistics',
        component: () => import('../pages/training/StatisticsPage.vue'),
        meta: { roles: ['DAO_TAO'] as RoleCode[], title: 'Thống kê hiệu quả đào tạo' },
      },
      // KE_TOAN (UC25-UC27)
      {
        name: 'finance-collect',
        path: 'finance/collect',
        component: () => import('../pages/finance/CollectTuitionPage.vue'),
        meta: { roles: ['KE_TOAN'] as RoleCode[], title: 'Thu học phí' },
      },
      {
        name: 'finance-refund',
        path: 'finance/refund',
        component: () => import('../pages/finance/RefundAdjustPage.vue'),
        meta: { roles: ['KE_TOAN'] as RoleCode[], title: 'Hoàn học phí & Điều chỉnh' },
      },
      {
        name: 'finance-revenue',
        path: 'finance/revenue',
        component: () => import('../pages/finance/RevenuePage.vue'),
        meta: { roles: ['KE_TOAN'] as RoleCode[], title: 'Doanh thu & Xuất Excel' },
      },
      // GIANG_VIEN (UC28-UC30)
      {
        name: 'instructor-classes',
        path: 'instructor/classes',
        component: () => import('../pages/instructor/InstructorClassesPage.vue'),
        meta: { roles: ['GIANG_VIEN'] as RoleCode[], title: 'Lớp dạy, Điểm danh & Điểm' },
      },
      // HOC_VIEN (UC31-UC33)
      {
        name: 'student-learning',
        path: 'student/learning',
        component: () => import('../pages/student/StudentLearningPage.vue'),
        meta: { roles: ['HOC_VIEN'] as RoleCode[], title: 'Thông tin học tập & Học phí' },
      },
      {
        name: 'student-evaluations',
        path: 'student/evaluations',
        component: () => import('../pages/student/StudentEvaluationPage.vue'),
        meta: { roles: ['HOC_VIEN'] as RoleCode[], title: 'Đánh giá chất lượng giảng dạy' },
      },
      {
        name: 'student-dropout',
        path: 'student/dropout',
        component: () => import('../pages/student/StudentDropoutPage.vue'),
        meta: { roles: ['HOC_VIEN'] as RoleCode[], title: 'Đơn xin thôi học' },
      },
    ],
  },
  {
    name: '404',
    path: '/404',
    component: () => import('../pages/404.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'public-home' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    window.scrollTo(0, 0)
  },
  routes,
})

router.beforeEach((to, _from, next) => {
  const loggedIn = isTokenValid()
  const isPublic = to.matched.some((record) => record.meta.requiresAuth === false)

  if (!isPublic && !loggedIn) {
    return next({ name: 'login' })
  }

  if (to.name === 'login' && loggedIn) {
    return next({ name: 'dashboard' })
  }

  const allowedRoles = to.meta.roles as RoleCode[] | undefined
  if (allowedRoles && loggedIn) {
    const user = getStoredUser()
    if (!user || !allowedRoles.includes(user.MaVaiTro)) {
      return next({ name: 'dashboard' })
    }
  }

  next()
})

export default router
