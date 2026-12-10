<template>
  <div class="space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Đánh giá & Phân nhóm chất lượng giảng viên</h1>
        <p class="text-sm text-[var(--va-secondary)]">
          Tổng hợp Điểm đánh giá TB, Tỷ lệ chuyên cần và Tỷ lệ hoàn thành khóa học để phân cụm giảng viên
        </p>
      </div>
    </div>

    <VaCard>
      <VaCardContent class="grid sm:grid-cols-4 gap-3 items-end">
        <VaInput v-model="tuNgay" type="date" label="Từ ngày (tùy chọn)" />
        <VaInput v-model="denNgay" type="date" label="Đến ngày (tùy chọn)" />
        <VaButton color="primary" icon="play_arrow" :loading="running" @click="runClustering"> Chạy đánh giá </VaButton>
        <VaButton preset="secondary" icon="refresh" @click="fetchSaved">Tải kết quả đã lưu</VaButton>
      </VaCardContent>
    </VaCard>

    <div class="grid sm:grid-cols-3 gap-4">
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Hiệu quả cao</div>
          <div class="text-2xl font-bold text-success mt-1">{{ countByLabel('HIEU_QUA_CAO') }} giảng viên</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Đạt chuẩn</div>
          <div class="text-2xl font-bold text-info mt-1">{{ countByLabel('DAT_CHUAN') }} giảng viên</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Cần cải thiện</div>
          <div class="text-2xl font-bold text-warning mt-1">{{ countByLabel('CAN_CAI_THIEN') }} giảng viên</div>
        </VaCardContent>
      </VaCard>
    </div>

    <VaCard v-if="items.length > 0">
      <VaCardTitle>Biểu đồ so sánh 3 chỉ số giảng viên</VaCardTitle>
      <VaCardContent>
        <div class="h-72">
          <BarChart :data="chartData" :options="chartOptions" />
        </div>
      </VaCardContent>
    </VaCard>

    <VaCard>
      <VaCardTitle>Bảng kết quả phân nhóm giảng viên</VaCardTitle>
      <VaCardContent>
        <VaDataTable
          :items="items"
          :columns="columns"
          :loading="loading"
          no-data-html="Chưa có dữ liệu phân nhóm. Nhấn 'Chạy đánh giá' để thực hiện."
        >
          <template #cell(TenGiangVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenGiangVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">
              {{ rowData.MaGiangVien }} • {{ rowData.ChuyenMon || '' }}
            </div>
          </template>
          <template #cell(DiemDanhGiaTB)="{ rowData }">
            <strong>{{ rowData.DiemDanhGiaTB }}</strong> / 5.0
          </template>
          <template #cell(TyLeChuyenCan)="{ rowData }">{{ rowData.TyLeChuyenCan }}%</template>
          <template #cell(TyLeHoanThanh)="{ rowData }">{{ rowData.TyLeHoanThanh }}%</template>
          <template #cell(NgayDanhGia)="{ rowData }">{{ formatDate(rowData.NgayDanhGia) }}</template>
          <template #cell(KetQua)="{ rowData }">
            <VaBadge :text="labelText(rowData.KetQua)" :color="labelColor(rowData.KetQua)" />
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import BarChart from '../../components/va-charts/chart-types/BarChart.vue'
import api from '../../services/api'
import { formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const items = ref<any[]>([])
const loading = ref(false)
const running = ref(false)
const tuNgay = ref('')
const denNgay = ref('')

const columns = [
  { key: 'TenGiangVien', label: 'Giảng viên' },
  { key: 'DiemDanhGiaTB', label: 'Điểm đánh giá TB' },
  { key: 'TyLeChuyenCan', label: 'Tỷ lệ chuyên cần' },
  { key: 'TyLeHoanThanh', label: 'Tỷ lệ hoàn thành' },
  { key: 'NgayDanhGia', label: 'Ngày đánh giá' },
  { key: 'KetQua', label: 'Phân loại K-means' },
]

const labelText = (k: string) => {
  if (k === 'HIEU_QUA_CAO') return 'Hiệu quả cao'
  if (k === 'DAT_CHUAN') return 'Đạt chuẩn'
  return 'Cần cải thiện'
}

const labelColor = (k: string) => {
  if (k === 'HIEU_QUA_CAO') return 'success'
  if (k === 'DAT_CHUAN') return 'info'
  return 'warning'
}

const countByLabel = (label: string) => items.value.filter((i) => i.KetQua === label).length

const chartData = computed(() => ({
  labels: items.value.map((i) => i.TenGiangVien),
  datasets: [
    {
      label: 'Điểm đánh giá TB (quy đổi %)',
      backgroundColor: '#2563EB',
      data: items.value.map((i) => Math.round((Number(i.DiemDanhGiaTB) / 5) * 100)),
    },
    {
      label: 'Tỷ lệ chuyên cần (%)',
      backgroundColor: '#10B981',
      data: items.value.map((i) => Number(i.TyLeChuyenCan)),
    },
    {
      label: 'Tỷ lệ hoàn thành (%)',
      backgroundColor: '#F59E0B',
      data: items.value.map((i) => Number(i.TyLeHoanThanh)),
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: { y: { beginAtZero: true, max: 100 } },
}

const fetchSaved = async () => {
  loading.value = true
  try {
    const res = await api.get('/hr/instructor-evaluations')
    items.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const runClustering = async () => {
  running.value = true
  try {
    const res = await api.post('/hr/instructor-evaluations/run', {
      tuNgay: tuNgay.value,
      denNgay: denNgay.value,
    })
    notify({ message: res.message, color: 'success' })
    await fetchSaved()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    running.value = false
  }
}

onMounted(fetchSaved)
</script>
