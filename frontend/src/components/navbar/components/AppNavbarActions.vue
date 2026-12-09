<template>
  <div class="app-navbar-actions flex items-center gap-2 pr-2">
    <VaButton preset="secondary" size="small" :to="{ name: 'public-home' }" icon="public">
      <span v-if="!isMobile">Trang công khai</span>
    </VaButton>
    <VaBadge v-if="!isMobile && user" :text="roleLabel" color="primary" class="mr-1" />
    <ProfileDropdown class="app-navbar-actions__item app-navbar-actions__item--profile" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import ProfileDropdown from './dropdowns/ProfileDropdown.vue'
import { getStoredUser, ROLE_LABELS } from '../../../utils/auth'

defineProps({
  isMobile: { type: Boolean, default: false },
})

const user = computed(() => getStoredUser())
const roleLabel = computed(() => (user.value ? ROLE_LABELS[user.value.MaVaiTro] || user.value.TenVaiTro : ''))
</script>
