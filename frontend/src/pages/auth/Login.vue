<template>
  <VaForm ref="formRef" @submit.prevent="submit">
    <h1 class="font-semibold text-3xl mb-2">Đăng nhập hệ thống</h1>
    <p class="text-base text-secondary mb-6 leading-5">
      Quản lý đào tạo & tuyển sinh trung tâm ngoại ngữ
    </p>

    <VaInput
      v-model="username"
      :rules="[(v: string) => !!v?.trim() || 'Vui lòng nhập tên đăng nhập']"
      class="mb-4"
      label="Tên đăng nhập"
      placeholder="Nhập username..."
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
            :name="isPasswordVisible.value ? 'mso-visibility_off' : 'mso-visibility'"
            class="cursor-pointer"
            color="secondary"
          />
        </template>
      </VaInput>
    </VaValue>

    <div class="auth-layout__options flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4">
      <VaCheckbox v-model="keepLoggedIn" class="mb-2 sm:mb-0" label="Ghi nhớ đăng nhập" />
      <RouterLink :to="{ name: 'recover-password' }" class="mt-2 sm:mt-0 sm:ml-1 font-semibold text-primary">
        Quên mật khẩu?
      </RouterLink>
    </div>

    <div class="flex justify-center mt-4">
      <VaButton :loading="loading" class="w-full" type="submit">Đăng nhập</VaButton>
    </div>
  </VaForm>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const router = useRouter()
const { init: notify } = useToast()

const username = ref('')
const password = ref('')
const keepLoggedIn = ref(false)
const loading = ref(false)

const submit = async () => {
  if (!username.value.trim() || !password.value) {
    return notify({ message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu', color: 'warning' })
  }

  loading.value = true
  try {
    const res: any = await api.post('/auth/login', {
      username: username.value.trim(),
      password: password.value,
    })

    const payload = res.data || res
    if (!payload.token) {
      throw new Error('Không nhận được token xác thực từ máy chủ')
    }

    const user = payload.user || payload
    localStorage.setItem('token', payload.token)
    localStorage.setItem('user', JSON.stringify(user))

    notify({ message: 'Đăng nhập thành công!', color: 'success' })
    await router.push({ name: 'dashboard' })
  } catch (err: any) {
    const msg =
      err.response?.data?.msg ||
      err.response?.data?.message ||
      err.message ||
      'Sai tài khoản hoặc mật khẩu'
    notify({ message: msg, color: 'danger' })
  } finally {
    loading.value = false
  }
}
</script>