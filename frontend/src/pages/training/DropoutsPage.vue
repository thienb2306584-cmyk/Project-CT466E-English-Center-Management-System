<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-2xl font-bold">Xử lý đơn xin thôi học</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Phê duyệt để giải phóng chỗ trong lớp học và chuyển hồ sơ sang Kế toán hoàn trả học phí
      </p>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="flex flex-wrap gap-3 items-end">
          <VaSelect
            v-model="statusFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái' },
              { value: 'CHO_DUYET', text: 'Chờ duyệt' },
              { value: 'DA_DUYET', text: 'Đã duyệt' },
              { value: 'TU_CHOI', text: 'Từ chối' },
            ]"
            value-by="value"
            text-by="text"
            label="Lọc trạng thái"
            class="w-64"
          />
          <VaButton preset="secondary" icon="refresh" @click="fetchDropouts">Tải lại</VaButton>
        </div>

        <VaDataTable :items="dropouts" :columns="columns" :loading="loading" no-data-html="Không có đơn thôi học nào">
          <template #cell(TenHocVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenHocVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaDon }} • {{ rowData.MaHocVien }}</div>
          </template>
          <template #cell(TenLoTrinh)="{ rowData }">
            <div>{{ rowData.TenLoTrinh }}</div>
            <div class="text-xs text-[var(--va-secondary)]">
              Lớp gần nhất: {{ rowData.TenLopGanNhat || 'Chưa xếp lớp' }}
            </div>
          </template>
          <template #cell(NgayGui)="{ rowData }">{{ formatDate(rowData.NgayGui) }}</template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge :text="statusLabel(rowData.TrangThai)" :color="statusColor(rowData.TrangThai)" />
          </template>
          <template #cell(actions)="{ rowData }">
            <div v-if="rowData.TrangThai === 'CHO_DUYET'" class="flex gap-2">
              <VaButton size="small" color="success" icon="check" @click="handleDecision(rowData, 'DA_DUYET')">
                Phê duyệt
              </VaButton>
              <VaButton
                size="small"
                color="danger"
                preset="secondary"
                icon="close"
                @click="handleDecision(rowData, 'TU_CHOI')"
              >
                Từ chối
              </VaButton>
            </div>
            <span v-else class="text-xs text-[var(--va-secondary)]">
              {{ rowData.TenNhanSuDuyet || '' }} ({{ formatDate(rowData.NgayDuyet) }})
            </span>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const dropouts = ref<any[]>([])
const loading = ref(false)
const statusFilter = ref('')

const columns = [
  { key: 'TenHocVien', label: 'Học viên / Mã đơn' },
  { key: 'TenLoTrinh', label: 'Lộ trình & Lớp' },
  { key: 'LyDo', label: 'Lý do xin thôi học' },
  { key: 'NgayGui', label: 'Ngày gửi' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Xử lý' },
]

const statusLabel = (s: string) => (s === 'CHO_DUYET' ? 'Chờ duyệt' : s === 'DA_DUYET' ? 'Đã duyệt' : 'Từ chối')
const statusColor = (s: string) => (s === 'CHO_DUYET' ? 'warning' : s === 'DA_DUYET' ? 'success' : 'danger')

const fetchDropouts = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/dropout-requests', { params: { trangThai: statusFilter.value } })
    dropouts.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const handleDecision = async (row: any, decision: 'DA_DUYET' | 'TU_CHOI') => {
  try {
    const res = await api.put(`/training/dropout-requests/${row.MaDon}`, { TrangThai: decision })
    notify({ message: res.message, color: 'success' })
    await fetchDropouts()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  }
}

watch(statusFilter, fetchDropouts)
onMounted(fetchDropouts)
</script>
