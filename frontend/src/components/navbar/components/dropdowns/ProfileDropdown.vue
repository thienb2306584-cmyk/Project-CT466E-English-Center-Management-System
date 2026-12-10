<template>
  <div class="profile-dropdown-wrapper">
    <VaDropdown v-model="isShown" :offset="[9, 0]" class="profile-dropdown" stick-to-edges>
      <template #anchor>
        <VaButton preset="secondary" color="textPrimary">
          <span class="profile-dropdown__anchor flex items-center gap-2">
            <VaAvatar :size="30" color="primary" text-color="white">
              <div class="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-4 w-4">
                  <path
                    fill-rule="evenodd"
                    d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
                    clip-rule="evenodd"
                  />
                </svg>
              </div>
            </VaAvatar>
            <span class="hidden sm:inline font-medium text-sm">{{ user?.HoTen || 'Tài khoản' }}</span>
            <VaIcon name="expand_more" size="small" />
          </span>
        </VaButton>
      </template>
      <VaDropdownContent class="profile-dropdown__content w-56 px-0 py-2">
        <div class="px-4 py-2 border-b border-[var(--va-background-border)] mb-1">
          <div class="font-semibold text-sm truncate">{{ user?.HoTen }}</div>
          <div class="text-xs text-[var(--va-secondary)]">{{ user?.TenDangNhap }} • {{ user?.TenVaiTro }}</div>
        </div>
        <VaList>
          <VaListItem :to="{ name: 'profile' }" class="px-4 py-2 cursor-pointer" @click="isShown = false">
            <VaIcon name="account_circle" class="mr-2" color="secondary" />
            <span>Thông tin cá nhân & Mật khẩu</span>
          </VaListItem>
          <VaListItem class="px-4 py-2 cursor-pointer text-danger" @click="openLogoutModal">
            <VaIcon name="logout" class="mr-2" color="danger" />
            <span>Đăng xuất</span>
          </VaListItem>
        </VaList>
      </VaDropdownContent>
    </VaDropdown>

    <VaModal
      v-model="showLogoutConfirm"
      title="Xác nhận đăng xuất"
      ok-text="Đăng xuất"
      cancel-text="Hủy"
      size="small"
      @ok="confirmLogout"
    >
      <p>Bạn có chắc chắn muốn kết thúc phiên làm việc hiện tại?</p>
    </VaModal>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vuestic-ui'
import { clearAuthSession, getStoredUser } from '../../../../utils/auth'
import api from '../../../../services/api'

const router = useRouter()
const { init: notify } = useToast()
const isShown = ref(false)
const showLogoutConfirm = ref(false)

const user = computed(() => getStoredUser())

const openLogoutModal = () => {
  isShown.value = false
  showLogoutConfirm.value = true
}

const confirmLogout = async () => {
  try {
    await api.post('/auth/logout')
  } catch {
    // Bỏ qua lỗi đăng xuất phía máy chủ
  } finally {
    clearAuthSession()
    notify({ message: 'Đã đăng xuất khỏi hệ thống', color: 'info' })
    await router.push({ name: 'login' })
  }
}
</script>
