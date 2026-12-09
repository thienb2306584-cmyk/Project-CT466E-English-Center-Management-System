<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold">Thông tin cá nhân & Bảo mật tài khoản</h1>

    <div class="grid lg:grid-cols-2 gap-6">
      <!-- UC03: Cập nhật thông tin cá nhân -->
      <VaCard>
        <VaCardTitle>Hồ sơ cá nhân</VaCardTitle>
        <VaCardContent>
          <VaInnerLoading :loading="loadingProfile">
            <form class="space-y-4" @submit.prevent="saveProfile">
              <div class="grid sm:grid-cols-2 gap-3 text-sm bg-[var(--va-background-element)] p-3 rounded-lg">
                <div>Tên đăng nhập: <strong>{{ profile.TenDangNhap }}</strong></div>
                <div>Vai trò: <VaBadge :text="profile.TenVaiTro" color="primary" /></div>
                <div class="sm:col-span-2">Họ và tên: <strong>{{ profile.HoTen }}</strong></div>
                <div v-if="profile.ChuyenMon" class="sm:col-span-2">Chuyên môn: {{ profile.ChuyenMon }}</div>
                <div v-if="profile.TrinhDo" class="sm:col-span-2">Trình độ: {{ profile.TrinhDo }}</div>
              </div>

              <div class="grid sm:grid-cols-2 gap-3">
                <VaInput v-model="profileForm.SoDienThoai" label="Số điện thoại *" required />
                <VaInput v-model="profileForm.Email" label="Email" />
                <VaInput v-model="profileForm.NgaySinh" type="date" label="Ngày sinh" />
                <VaSelect
                  v-model="profileForm.GioiTinh"
                  :options="[
                    { value: 'NAM', text: 'Nam' },
                    { value: 'NU', text: 'Nữ' },
                    { value: 'KHAC', text: 'Khác' },
                  ]"
                  value-by="value"
                  text-by="text"
                  label="Giới tính"
                />
                <VaInput
                  v-if="profile.MaVaiTro === 'HOC_VIEN'"
                  v-model="profileForm.DiaChi"
                  class="sm:col-span-2"
                  label="Địa chỉ liên hệ"
                />
              </div>

              <div class="flex justify-end">
                <VaButton type="submit" :loading="savingProfile" icon="save">Lưu thay đổi</VaButton>
              </div>
            </form>
          </VaInnerLoading>
        </VaCardContent>
      </VaCard>

      <!-- UC04: Đặt lại mật khẩu -->
      <VaCard>
        <VaCardTitle>Đổi mật khẩu đăng nhập</VaCardTitle>
        <VaCardContent>
          <form class="space-y-4" @submit.prevent="submitPassword">
            <VaInput
              v-model="pwdForm.MatKhauHienTai"
              type="password"
              label="Mật khẩu hiện tại *"
              placeholder="Nhập mật khẩu đang dùng..."
              required
            />
            <VaInput
              v-model="pwdForm.MatKhauMoi"
              type="password"
              label="Mật khẩu mới (tối thiểu 6 ký tự) *"
              placeholder="Nhập mật khẩu mới..."
              required
            />
            <VaInput
              v-model="pwdForm.XacNhanMatKhau"
              type="password"
              label="Xác nhận mật khẩu mới *"
              placeholder="Nhập lại mật khẩu mới..."
              required
            />
            <div class="flex justify-end">
              <VaButton type="submit" color="warning" :loading="savingPassword" icon="lock_reset">
                Đổi mật khẩu
              </VaButton>
            </div>
          </form>
        </VaCardContent>
      </VaCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()

const loadingProfile = ref(false)
const savingProfile = ref(false)
const savingPassword = ref(false)

const profile = ref<any>({})
const profileForm = ref({
  SoDienThoai: '',
  Email: '',
  NgaySinh: '',
  GioiTinh: 'NAM',
  DiaChi: '',
})

const pwdForm = ref({
  MatKhauHienTai: '',
  MatKhauMoi: '',
  XacNhanMatKhau: '',
})

const fetchProfile = async () => {
  loadingProfile.value = true
  try {
    const res = await api.get('/auth/profile')
    profile.value = res.data || {}
    profileForm.value = {
      SoDienThoai: res.data?.SoDienThoai || '',
      Email: res.data?.Email || '',
      NgaySinh: res.data?.NgaySinh ? String(res.data.NgaySinh).slice(0, 10) : '',
      GioiTinh: res.data?.GioiTinh || 'NAM',
      DiaChi: res.data?.DiaChi || '',
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingProfile.value = false
  }
}

const saveProfile = async () => {
  savingProfile.value = true
  try {
    const res = await api.put('/auth/profile', profileForm.value)
    profile.value = res.data
    notify({ message: res.message, color: 'success' })
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    savingProfile.value = false
  }
}

const submitPassword = async () => {
  if (pwdForm.value.MatKhauMoi !== pwdForm.value.XacNhanMatKhau) {
    return notify({ message: 'Mật khẩu mới và xác nhận mật khẩu không trùng khớp', color: 'warning' })
  }
  savingPassword.value = true
  try {
    const res = await api.put('/auth/change-password', pwdForm.value)
    notify({ message: res.message, color: 'success' })
    pwdForm.value = { MatKhauHienTai: '', MatKhauMoi: '', XacNhanMatKhau: '' }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    savingPassword.value = false
  }
}

onMounted(fetchProfile)
</script>
