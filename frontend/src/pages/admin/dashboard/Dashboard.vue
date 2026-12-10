<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h1 class="text-2xl font-bold">Xin chào, {{ user?.HoTen }}</h1>
        <p class="text-sm text-[var(--va-secondary)]">
          Cổng làm việc phân hệ <strong>{{ user?.TenVaiTro }}</strong>
        </p>
      </div>
    </div>

    <VaInnerLoading :loading="loading">
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <VaCard v-for="card in cards" :key="card.label">
          <VaCardContent class="flex items-center justify-between">
            <div>
              <div class="text-xs font-semibold uppercase text-[var(--va-secondary)] mb-1">{{ card.label }}</div>
              <div class="text-2xl font-bold">
                {{ card.isCurrency ? formatCurrency(card.value) : card.value }}
              </div>
            </div>
            <VaAvatar :color="card.color || 'primary'" size="large">
              <VaIcon :name="card.icon || 'analytics'" color="white" />
            </VaAvatar>
          </VaCardContent>
        </VaCard>
      </div>
    </VaInnerLoading>

    <VaCard>
      <VaCardTitle>Điều hướng nhanh theo vai trò</VaCardTitle>
      <VaCardContent>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <VaButton
            v-for="link in quickLinks"
            :key="link.name"
            :to="{ name: link.name }"
            preset="secondary"
            border-color="primary"
            class="justify-start py-3"
            :icon="link.icon"
          >
            {{ link.label }}
          </VaButton>
        </div>
      </VaCardContent>
    </VaCard>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import api from '../../../services/api'
import { getStoredUser, formatCurrency } from '../../../utils/auth'

const user = computed(() => getStoredUser())
const cards = ref<any[]>([])
const loading = ref(false)

const quickLinks = computed(() => {
  const role = user.value?.MaVaiTro
  if (role === 'DAO_TAO') {
    return [
      { name: 'training-roadmaps', label: 'Lộ trình & Khóa học', icon: 'menu_book' },
      { name: 'training-classes', label: 'Mở lớp & Quản lý buổi học', icon: 'calendar_month' },
      { name: 'training-admissions', label: 'Tiếp nhận giữ chỗ & Kiểm tra đầu vào', icon: 'assignment_ind' },
      { name: 'training-enrollments', label: 'Đăng ký lộ trình & Xếp lớp', icon: 'how_to_reg' },
      { name: 'training-dropouts', label: 'Duyệt đơn thôi học', icon: 'rule' },
      { name: 'training-statistics', label: 'Thống kê hiệu quả đào tạo', icon: 'bar_chart' },
    ]
  }
  if (role === 'KE_TOAN') {
    return [
      { name: 'finance-collect', label: 'Thu học phí toàn lộ trình', icon: 'receipt_long' },
      { name: 'finance-refund', label: 'Hoàn học phí & Bút toán điều chỉnh', icon: 'currency_exchange' },
      { name: 'finance-revenue', label: 'Thống kê doanh thu & Xuất Excel', icon: 'trending_up' },
    ]
  }
  if (role === 'NHAN_SU') {
    return [
      { name: 'hr-staff', label: 'Quản lý hồ sơ nhân sự', icon: 'badge' },
      { name: 'hr-accounts', label: 'Cấp & Khóa tài khoản', icon: 'key' },
      { name: 'hr-configs', label: 'Cấu hình tham số hệ thống', icon: 'tune' },
      { name: 'hr-audit-logs', label: 'Tra cứu nhật ký hệ thống', icon: 'history' },
      { name: 'hr-evaluation', label: 'Đánh giá & Xếp loại giảng viên', icon: 'analytics' },
    ]
  }
  if (role === 'GIANG_VIEN') {
    return [{ name: 'instructor-classes', label: 'Lớp dạy, Điểm danh & Chấm điểm cuối khóa', icon: 'fact_check' }]
  }
  return [
    { name: 'student-learning', label: 'Tiến độ, Lịch học, Kết quả & Học phí', icon: 'school' },
    { name: 'student-evaluations', label: 'Đánh giá chất lượng giảng dạy', icon: 'star_rate' },
    { name: 'student-dropout', label: 'Nộp đơn xin thôi học', icon: 'outgoing_mail' },
  ]
})

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.get('/auth/dashboard')
    cards.value = res.data?.cards || []
  } catch {
    cards.value = []
  } finally {
    loading.value = false
  }
})
</script>
