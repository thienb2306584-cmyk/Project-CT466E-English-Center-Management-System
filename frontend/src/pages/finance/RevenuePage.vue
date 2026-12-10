<template>
  <div class="space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Thống kê doanh thu & Xuất báo cáo Excel</h1>
        <p class="text-sm text-[var(--va-secondary)]">
          Tổng hợp thu học phí, hoàn phí, bút toán điều chỉnh và doanh thu thuần
        </p>
      </div>
      <VaButton
        color="success"
        icon="download"
        :disabled="report.GiaoDich.length === 0"
        :loading="exporting"
        @click="exportExcel"
      >
        Xuất báo cáo Excel (.xlsx)
      </VaButton>
    </div>

    <VaCard>
      <VaCardContent class="grid sm:grid-cols-4 gap-3 items-end">
        <VaSelect
          v-model="filters.ky"
          :options="[
            { value: 'ngay', text: 'Theo ngày' },
            { value: 'thang', text: 'Theo tháng' },
            { value: 'quy', text: 'Theo quý' },
            { value: 'nam', text: 'Theo năm' },
          ]"
          value-by="value"
          text-by="text"
          label="Kỳ thống kê"
        />
        <VaInput v-model="filters.tuNgay" type="date" label="Từ ngày" />
        <VaInput v-model="filters.denNgay" type="date" label="Đến ngày" />
        <VaButton color="primary" icon="search" @click="fetchReport">Xem thống kê</VaButton>
      </VaCardContent>
    </VaCard>

    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Tổng thu học phí</div>
          <div class="text-xl font-bold text-success mt-1">{{ formatCurrency(report.TongQuan.TongThu) }}</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Tổng hoàn học phí</div>
          <div class="text-xl font-bold text-danger mt-1">{{ formatCurrency(report.TongQuan.TongHoan) }}</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Bút toán điều chỉnh</div>
          <div class="text-xl font-bold text-info mt-1">{{ formatCurrency(report.TongQuan.TongDieuChinh) }}</div>
        </VaCardContent>
      </VaCard>
      <VaCard>
        <VaCardContent>
          <div class="text-xs uppercase font-semibold text-[var(--va-secondary)]">Doanh thu thuần</div>
          <div class="text-xl font-bold text-primary mt-1">{{ formatCurrency(report.TongQuan.DoanhThuThuan) }}</div>
        </VaCardContent>
      </VaCard>
    </div>

    <VaCard v-if="report.BieuDo.length > 0">
      <VaCardTitle>Biểu đồ doanh thu theo kỳ</VaCardTitle>
      <VaCardContent>
        <div class="h-72">
          <BarChart :data="chartData" :options="{ responsive: true, maintainAspectRatio: false }" />
        </div>
      </VaCardContent>
    </VaCard>

    <VaCard>
      <VaCardTitle>Bảng chi tiết chứng từ giao dịch</VaCardTitle>
      <VaCardContent>
        <VaDataTable
          :items="report.GiaoDich"
          :columns="columns"
          :loading="loading"
          no-data-html="Không có giao dịch tài chính trong khoảng thời gian đã chọn"
        >
          <template #cell(SoBienLai)="{ rowData }">
            <div class="font-semibold">{{ rowData.SoBienLai }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaGiaoDich }}</div>
          </template>
          <template #cell(SoTien)="{ rowData }">{{ formatCurrency(rowData.SoTien) }}</template>
          <template #cell(NgayGiaoDich)="{ rowData }">{{ formatDateTime(rowData.NgayGiaoDich) }}</template>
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
import { formatCurrency, formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const loading = ref(false)
const exporting = ref(false)
const filters = ref({ ky: 'thang', tuNgay: '', denNgay: '' })
const report = ref<any>({
  TongQuan: { TongThu: 0, TongHoan: 0, TongDieuChinh: 0, DoanhThuThuan: 0, SoGiaoDich: 0 },
  BieuDo: [],
  GiaoDich: [],
})

const columns = [
  { key: 'SoBienLai', label: 'Biên lai / Mã GD' },
  { key: 'TenHocVien', label: 'Học viên' },
  { key: 'TenLoTrinh', label: 'Lộ trình' },
  { key: 'LoaiGiaoDich', label: 'Loại giao dịch' },
  { key: 'HinhThuc', label: 'Hình thức' },
  { key: 'SoTien', label: 'Số tiền' },
  { key: 'NgayGiaoDich', label: 'Ngày GD' },
]

const chartData = computed(() => ({
  labels: report.value.BieuDo.map((b: any) => b.Ky),
  datasets: [
    { label: 'Tổng thu', backgroundColor: '#10B981', data: report.value.BieuDo.map((b: any) => b.TongThu) },
    { label: 'Tổng hoàn', backgroundColor: '#EF4444', data: report.value.BieuDo.map((b: any) => b.TongHoan) },
    {
      label: 'Doanh thu thuần',
      backgroundColor: '#2563EB',
      data: report.value.BieuDo.map((b: any) => b.DoanhThuThuan),
    },
  ],
}))

const fetchReport = async () => {
  loading.value = true
  try {
    const res = await api.get('/finance/revenue', { params: filters.value })
    report.value = res.data || {
      TongQuan: { TongThu: 0, TongHoan: 0, TongDieuChinh: 0, DoanhThuThuan: 0 },
      BieuDo: [],
      GiaoDich: [],
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const exportExcel = async () => {
  exporting.value = true
  try {
    const blob = await api.downloadBlob('/finance/revenue/export', filters.value)
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `BaoCaoDoanhThu_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)
    notify({ message: 'Đã xuất tệp báo cáo Excel thành công', color: 'success' })
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    exporting.value = false
  }
}

onMounted(fetchReport)
</script>
