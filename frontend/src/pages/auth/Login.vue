<template>
  <VaForm ref="formRef" @submit.prevent="submit">
    <h1 class="font-bold text-3xl mb-2">Đăng nhập hệ thống</h1>
    <p class="text-sm text-[var(--va-secondary)] mb-6">
      Cổng làm việc nội bộ & học tập — Trung tâm Anh ngữ ECMS
    </p>

    <VaInput
      v-model="username"
      :rules="[(v: string) => !!v?.trim() || 'Vui lòng nhập tên đăng nhập']"
      class="mb-4"
      label="Tên đăng nhập"
      placeholder="Nhập tên đăng nhập..."
      autofocus
    />

    <VaValue v-slot="isPasswordVisible" :default-value="false">
      <VaInput
        v-model="password"
        :rules="[(v: string) => !!v || 'Vui lòng nhập mật khẩu']"
        :type="isPasswordVisible.value ? 'text' : 'password'"
        class="mb-4"
        label="Mật khẩu"
        placeholder="Nhập mật khẩu..."
        @clickAppendInner.stop="isPasswordVisible.value = !isPasswordVisible.value"
      >
        <template #appendInner>
          <VaIcon
            :name="isPasswordVisible.value ? 'visibility_off' : 'visibility'"
            class="cursor-pointer"
            color="secondary"
          />
        </template>
      </VaInput>
    </VaValue>

    <VaButton :loading="loading" class="w-full mb-4" type="submit" size="large">Đăng nhập</VaButton>

    <div class="text-center mb-5">
      <RouterLink :to="{ name: 'public-home' }" class="text-sm font-semibold text-primary hover:underline">
        ← Quay lại Trang thông tin công khai
      </RouterLink>
    </div>

    <div class="p-3 rounded-lg bg-[var(--va-background-element)] border border-[var(--va-background-border)] text-xs">
      <div class="font-semibold mb-2 text-[var(--va-secondary)]">Tài khoản mẫu (mật khẩu: 123456):</div>
      <div class="flex flex-wrap gap-1.5">
        <VaButton
          v-for="demo in demoAccounts"
          :key="demo.u"
          size="small"
          preset="secondary"
          @click="fillDemo(demo.u)"
        >
          {{ demo.label }} ({{ demo.u }})
        </VaButton>
      </div>
    </div>
  </VaForm>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { setAuthSession, extractErrorMessage, type AuthUser } from '../../utils/auth'

const router = useRouter()
const { init: notify } = useToast()

const username = ref('')
const password = ref('')
const loading = ref(false)

const demoAccounts = [
  { u: 'admin_dt', label: 'Đào tạo' },
  { u: 'admin_kt', label: 'Kế toán' },
  { u: 'admin_ns', label: 'Nhân sự' },
  { u: 'gv01', label: 'Giảng viên' },
  { u: 'hv01', label: 'Học viên' },
]

const fillDemo = (u: string) => {
  username.value = u
  password.value = '123456'
}

const submit = async () => {
  if (!username.value.trim() || !password.value) {
    return notify({ message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu', color: 'warning' })
  }

  loading.value = true
  try {
    const res = await api.post<{ token: string; user: AuthUser }>('/auth/login', {
      TenDangNhap: username.value.trim(),
      MatKhau: password.value,
    })

    if (!res.data?.token) {
      throw new Error('Không nhận được token xác thực từ máy chủ')
    }

    setAuthSession(res.data.token, res.data.user)
    notify({ message: res.message || 'Đăng nhập thành công!', color: 'success' })
    await router.push({ name: 'dashboard' })
  } catch (err) {
    notify({ message: extractErrorMessage(err, 'Tên đăng nhập hoặc mật khẩu không chính xác'), color: 'danger' })
  } finally {
    loading.value = false
  }
}
</script>
