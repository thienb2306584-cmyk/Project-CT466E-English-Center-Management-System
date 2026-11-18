<template>
  <VaForm ref="formRef" @submit.prevent="submit">
    <h1 class="font-semibold text-4xl mb-4">Log in</h1>
    <p class="text-base mb-4 leading-5">
      New to Vuestic?
      <RouterLink :to="{ name: 'signup' }" class="font-semibold text-primary">Sign up</RouterLink>
    </p>

    <VaInput
      v-model="username"
      :rules="[(v: string) => !!v || 'Vui lòng nhập tên đăng nhập']"
      class="mb-4"
      label="Tên đăng nhập"
    />

    <VaValue v-slot="isPasswordVisible" :default-value="false">
      <VaInput
        v-model="password"
        :rules="[(v: string) => !!v || 'Vui lòng nhập mật khẩu']"
        :type="isPasswordVisible.value ? 'text' : 'password'"
        class="mb-4"
        label="Password"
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

    <div class="auth-layout__options flex flex-col sm:flex-row items-start sm:items-center justify-between">
      <VaCheckbox v-model="keepLoggedIn" class="mb-2 sm:mb-0" label="Keep me signed in on this device" />
      <RouterLink :to="{ name: 'recover-password' }" class="mt-2 sm:mt-0 sm:ml-1 font-semibold text-primary">
        Forgot password?
      </RouterLink>
    </div>

    <div class="flex justify-center mt-4">
      <VaButton :loading="loading" class="w-full" type="submit">Login</VaButton>
    </div>
  </VaForm>
</template>

<script setup lang="ts">
import { ref } from 'vue'
// import { useRouter } from 'vue-router'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

// const router = useRouter()
const { init: notify } = useToast()

const username = ref('')
const password = ref('')
const keepLoggedIn = ref(false)
const loading = ref(false)

const submit = async () => {
  if (!username.value || !password.value) {
    return notify({ message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu', color: 'warning' })
  }

  loading.value = true
  try {
    const res: any = await api.post('/auth/login', {
      username: username.value,
      password: password.value,
    })

    const payload = res.data || res
    const user = payload.user || payload

    localStorage.setItem('token', payload.token)
    localStorage.setItem('user', JSON.stringify(user))

    notify({ message: 'Đăng nhập thành công!', color: 'success' })

    const role = user.vai_tro || user.ten_vai_tro
    // router.push(role === 'HocVien' ? '/student/home' : '/admin/dashboard')
    window.location.href = role === 'HocVien' ? '/student/home' : '/admin/dashboard'
  } catch (err: any) {
    const msg = err.response?.data?.msg || 'Sai tài khoản hoặc mật khẩu'
    notify({ message: msg, color: 'danger' })
  } finally {
    loading.value = false
  }
}
</script>