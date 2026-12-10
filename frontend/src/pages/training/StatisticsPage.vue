<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Thống kê hiệu quả đào tạo</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Theo dõi tỷ lệ lấp đầy lớp học, tỷ lệ đạt khóa học và điểm hài lòng của học viên
      </p>
    </div>

    <VaCard>
      <VaCardContent class="grid sm:grid-cols-5 gap-3 items-end">
        <VaSelect
          v-model="filters.maLoTrinh"
          :options="roadmapOptions"
          value-by="value"
          text-by="text"
          label="Lộ trình"
          clearable
        />
        <VaSelect
          v-model="filters.maKhoaHoc"
          :options="courseOptions"
          value-by="value"
          text-by="text"
          label="Khóa học"
          clearable
        />
        <VaInput v-model="filters.tuNgay" type="date" label="Từ ngày khai giảng" />
        <VaInput v-model="filters.denNgay" type="date" label="Đến ngày khai giảng" />
        <VaButton color="primary" icon="search" @click="fetchStats">Xem thống kê</VaButton>
      </VaCardContent>
    </VaCard>

    <div class="grid sm:grid-cols-4 gap-4">
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Số lớp thống kê</div>
          <div class="text-2xl font-bold mt-1">{{ stats.TongQuan.SoLop }} lớp</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Tỷ lệ lấp đầy TB</div>
          <div class="text-2xl font-bold text-primary mt-1">{{ stats.TongQuan.TyLeLapDayTB }}%</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Tỷ lệ đạt khóa học</div>
          <div class="text-2xl font-bold text-success mt-1">{{ stats.TongQuan.TyLeDatTB }}%</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Điểm hài lòng TB</div>
          <div class="text-2xl font-bold text-warning mt-1">{{ stats.TongQuan.DiemHaiLongTB }} / 5.0</div>
        </VaCardContent>
      </VaCard>
    </div>

    <VaCard v-if="stats.ChiTietLop.length > 0">
      <VaCardTitle>Biểu đồ tỷ lệ lấp đầy sĩ số theo lớp (%)</VaCardTitle>
      <VaCardContent>
        <div class="h-64">
          <BarChart
            :data="chartData"
            :options="{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }"
          />
        </div>
      </VaCardContent>
    </VaCard>

    <VaCard>
      <VaCardTitle>Bảng số liệu chi tiết theo lớp</VaCardTitle>
      <VaCardContent>
        <VaDataTable
          :items="stats.ChiTietLop"
          :columns="columns"
          :loading="loading"
          no-data-html="Không có dữ liệu thống kê phù hợp"
        >
          <template #cell(SiSo)="{ rowData }">{{ rowData.SiSoThucTe }} / {{ rowData.SiSoToiDa }}</template>
          <template #cell(TyLeLapDay)="{ rowData }">{{ rowData.TyLeLapDay }}%</template>
          <template #cell(TyLeDat)="{ rowData }">
            {{ rowData.TyLeDat !== null ? `${rowData.TyLeDat}% (${rowData.SoDat}/${rowData.SoDaXet})` : 'Chưa xét' }}
          </template>
          <template #cell(DiemHaiLongGV)="{ rowData }">
            {{ rowData.DiemHaiLongGV !== null ? `${rowData.DiemHaiLongGV}/5` : '—' }}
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
import { extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const loading = ref(false)
const roadmaps = ref<any[]>([])
const courses = ref<any[]>([])
const filters = ref({ maLoTrinh: '', maKhoaHoc: '', tuNgay: '', denNgay: '' })
const stats = ref<any>({
  TongQuan: { SoLop: 0, TyLeLapDayTB: 0, TyLeDatTB: 0, DiemHaiLongTB: 0 },
  ChiTietLop: [],
})

const columns = [
  { key: 'TenLop', label: 'Lớp học' },
  { key: 'TenKhoaHoc', label: 'Khóa học' },
  { key: 'SiSo', label: 'Sĩ số' },
  { key: 'TyLeLapDay', label: 'Tỷ lệ lấp đầy' },
  { key: 'TyLeDat', label: 'Tỷ lệ đạt' },
  { key: 'DiemHaiLongGV', label: 'Đánh giá GV TB' },
]

const roadmapOptions = computed(() => roadmaps.value.map((r) => ({ value: r.MaLoTrinh, text: r.TenLoTrinh })))
const courseOptions = computed(() =>
  courses.value
    .filter((c) => !filters.value.maLoTrinh || c.MaLoTrinh === filters.value.maLoTrinh)
    .map((c) => ({ value: c.MaKhoaHoc, text: c.TenKhoaHoc })),
)

const chartData = computed(() => ({
  labels: stats.value.ChiTietLop.map((c: any) => c.TenLop),
  datasets: [
    {
      label: 'Tỷ lệ lấp đầy (%)',
      backgroundColor: '#2563EB',
      data: stats.value.ChiTietLop.map((c: any) => c.TyLeLapDay),
    },
  ],
}))

const fetchStats = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/statistics', { params: filters.value })
    stats.value = res.data || {
      TongQuan: { SoLop: 0, TyLeLapDayTB: 0, TyLeDatTB: 0, DiemHaiLongTB: 0 },
      ChiTietLop: [],
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const [rRes, cRes] = await Promise.all([api.get('/training/roadmaps'), api.get('/training/courses')])
  roadmaps.value = rRes.data || []
  courses.value = cRes.data || []
  await fetchStats()
})
</script>
