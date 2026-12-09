import axios, { type AxiosRequestConfig } from 'axios'
import { clearAuthSession } from '../utils/auth'

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

instance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      clearAuthSession()
      if (window.location.pathname !== '/auth/login') {
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  },
)

export interface ApiResponse<T = any> {
  success: boolean
  message: string
  data?: T
}

const api = {
  get: <T = any>(url: string, config?: AxiosRequestConfig) =>
    instance.get(url, config) as Promise<ApiResponse<T>>,
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    instance.post(url, data, config) as Promise<ApiResponse<T>>,
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    instance.put(url, data, config) as Promise<ApiResponse<T>>,
  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    instance.patch(url, data, config) as Promise<ApiResponse<T>>,
  delete: <T = any>(url: string, config?: AxiosRequestConfig) =>
    instance.delete(url, config) as Promise<ApiResponse<T>>,
  downloadBlob: async (url: string, params?: Record<string, any>): Promise<Blob> => {
    const res = await instance.get(url, { params, responseType: 'blob' })
    return res as unknown as Blob
  },
}

export default api
