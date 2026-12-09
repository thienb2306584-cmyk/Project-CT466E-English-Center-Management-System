<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-2xl font-bold">Tra cứu nhật ký hệ thống</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Theo dõi toàn bộ thao tác nhạy cảm: ghi đè khóa học, xóa mềm, khóa tài khoản và sửa cấu hình
      </p>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-5 gap-3">
          <VaInput v-model="filters.search" label="Từ khóa" placeholder="Mã bản ghi, lý do, user..." clearable />
          <VaSelect
            v-model="filters.hanhDong"
            :options="[
              { value: '', text: 'Tất cả hành động' },
              { value: 'GHI_DE_KHOA_HOC', text: 'Ghi đè khóa học' },
              { value: 'XOA_MEM', text: 'Xóa mềm' },
              { value: 'CAP_NHAT_CAU_HINH', text: 'Cập nhật cấu hình' },
              { value: 'KHOA_TAI_KHOAN', text: 'Khóa/Mở tài khoản' },
            ]"
            value-by="value"
            text-by="text"
            label="Hành động"
          />
          <VaInput v-model="filters.tuNgay" type="date" label="Từ ngày" />
          <VaInput v-model="filters.denNgay" type="date" label="Đến ngày" />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="search" class="w-full" @click="fetchLogs">Lọc dữ liệu</VaButton>
          </div>
        </div>

        <VaDataTable
          :items="logs"
          :columns="columns"
          :loading="loading"
          no-data-html="Không có dữ liệu nhật ký phù hợp"
        >
          <template #cell(HanhDong)="{ rowData }">
            <VaBadge :text="rowData.HanhDong" :color="actionColor(rowData.HanhDong)" />
          </template>
          <template #cell(ThoiGian)="{ rowData }">
            {{ formatDateTime(rowData.ThoiGian) }}
          </template>
          <template #cell(NguoiThucHien)="{ rowData }">
            <div class="font-semibold">{{ rowData.NguoiThucHien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.TenDangNhap }}</div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const logs = ref<any[]>([])
const loading = ref(false)
const filters = ref({
  search: '',
  hanhDong: '',
  tuNgay: '',
  denNgay: '',
})

const columns = [
  { key: 'MaNhatKy', label: 'ID' },
  { key: 'ThoiGian', label: 'Thời gian' },
  { key: 'HanhDong', label: 'Hành động' },
  { key: 'BangTacDong', label: 'Bảng tác động' },
  { key: 'MaBanGhi', label: 'Mã bản ghi' },
  { key: 'NguoiThucHien', label: 'Người thực hiện' },
  { key: 'LyDo', label: 'Lý do chi tiết' },
]

const actionColor = (action: string) => {
  if (action === 'XOA_MEM') return 'danger'
  if (action === 'KHOA_TAI_KHOAN') return 'warning'
  if (action === 'GHI_DE_KHOA_HOC') return 'info'
  return 'primary'
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const res = await api.get('/hr/audit-logs', { params: filters.value })
    logs.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

onMounted(fetchLogs)
</script>
