import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'

import AuthLayout from '../layouts/AuthLayout.vue'
import AppLayout from '../layouts/AppLayout.vue'

// Kiểm tra token tồn tại và chưa hết hạn (exp)
function isTokenValid(): boolean {
  const token = localStorage.getItem('token')
  if (!token) return false

  try {
    const payloadBase64 = token.split('.')[1]
    if (!payloadBase64) return false
    const payload = JSON.parse(atob(payloadBase64))
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      return false
    }
    return true
  } catch {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    return false
  }
}

const routes: Array<RouteRecordRaw> = [
  {
    name: 'admin',
    path: '/',
    component: AppLayout,
    redirect: { name: 'dashboard' },
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../pages/admin/dashboard/Dashboard.vue'),
      },
      {
        path: 'courses',
        name: 'courses',
        component: () => import('../pages/education/CoursePage.vue'),
        meta: { roles: ['Admin', 'DaoTao'] },
      },
      {
        path: 'classes',
        name: 'classes',
        component: () => import('../pages/education/ClassPage.vue'),
        meta: { roles: ['Admin', 'DaoTao'] },
      },
      {
        path: 'students',
        name: 'students',
        component: () => import('../pages/education/StudentPage.vue'),
        meta: { roles: ['Admin', 'DaoTao', 'TuVan'] },
      },
      {
        path: 'fees',
        name: 'fees',
        component: () => import('../pages/finance/FeePage.vue'),
        meta: { roles: ['Admin', 'DaoTao', 'KeToan'] },
      },
      {
        path: 'roadmaps',
        name: 'roadmaps',
        component: () => import('../pages/education/MapPage.vue'),
        meta: { roles: ['Admin', 'DaoTao'] },
      },
      {
        path: 'rooms',
        name: 'rooms',
        component: () => import('../pages/education/RoomsPage.vue'),
        meta: { roles: ['Admin', 'DaoTao'] },
      },
      {
        path: 'enrolls',
        name: 'enrolls',
        component: () => import('../pages/education/EnrollmentPage.vue'),
        meta: { roles: ['Admin', 'DaoTao'] },
      },
      {
        path: 'AttendanceAndGradePage',
        name: 'AttendanceAndGradePage',
        component: () => import('../pages/education/AttendanceAndGradePage.vue'),
        meta: { roles: ['Admin', 'DaoTao', 'GiangVien'] },
      },
      {
        name: 'staffs',
        path: 'staffs',
        component: () => import('../pages/hr/StaffPage.vue'),
        meta: { roles: ['Admin'] },
      },
      {
        name: 'payrolls',
        path: 'payrolls',
        component: () => import('../pages/finance/PayrollPage.vue'),
        meta: { roles: ['Admin', 'KeToan'] },
      },
      {
        name: 'staffAttendance',
        path: 'staffAttendance',
        component: () => import('../pages/hr/StaffAttendancePage.vue'),
        meta: { roles: ['Admin', 'DaoTao', 'KeToan', 'GiangVien', 'TuVan'] },
      },
    ],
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
        name: 'signup',
        path: 'signup',
        component: () => import('../pages/auth/Signup.vue'),
      },
      {
        name: 'recover-password',
        path: 'recover-password',
        component: () => import('../pages/auth/RecoverPassword.vue'),
      },
      {
        name: 'recover-password-email',
        path: 'recover-password-email',
        component: () => import('../pages/auth/CheckTheEmail.vue'),
      },
      {
        path: '',
        redirect: { name: 'login' },
      },
    ],
  },
  {
    name: '404',
    path: '/404',
    component: () => import('../pages/404.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'dashboard' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    } else {
      window.scrollTo(0, 0)
    }
  },
  routes,
})

// Navigation Guard: Ép đăng nhập trước khi sử dụng & kiểm tra hết hạn Token
router.beforeEach((to, _from, next) => {
  const loggedIn = isTokenValid()
  const isPublicAuth = to.matched.some((record) => record.meta.requiresAuth === false)

  // 1. Chưa đăng nhập hoặc Token hết hạn -> Đá về /auth/login
  if (!isPublicAuth && !loggedIn) {
    return next({ name: 'login' })
  }

  // 2. Đã đăng nhập rồi mà vào lại /auth/login -> Đẩy vào dashboard
  if (to.name === 'login' && loggedIn) {
    return next({ name: 'dashboard' })
  }

  // 3. Kiểm tra quyền truy cập trang nếu route có khai báo meta.roles
  const allowedRoles = to.meta.roles as string[] | undefined
  if (allowedRoles && loggedIn) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const userRole = user.ten_vai_tro || user.vai_tro || user.role
      if (userRole && !allowedRoles.includes(userRole)) {
        return next({ name: 'dashboard' })
      }
    } catch {
      // Bỏ qua nếu chưa lưu user object
    }
  }

  next()
})

export default router