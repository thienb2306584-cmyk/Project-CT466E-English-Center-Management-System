<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Thông tin học tập & Học phí cá nhân</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Theo dõi tiến độ lộ trình, lịch học, điểm danh, điểm đánh giá cuối khóa và biên lai học phí
      </p>
    </div>

    <VaInnerLoading :loading="loading">
      <div v-if="overview" class="space-y-5">
        <VaCard v-if="overview.DangKyLoTrinh.length > 0">
          <VaCardTitle>Tiến độ lộ trình: {{ overview.DangKyLoTrinh[0].TenLoTrinh }}</VaCardTitle>
          <VaCardContent class="space-y-4">
            <div class="flex flex-wrap gap-4 text-sm">
              <div>
                Trạng thái học tập:
                <VaBadge :text="overview.DangKyLoTrinh[0].TrangThaiHocTap" color="primary" />
              </div>
              <div>
                Học phí:
                <VaBadge :text="overview.DangKyLoTrinh[0].TrangThaiHocPhi" color="success" />
              </div>
              <div v-if="overview.DangKyLoTrinh[0].KetQuaTongThe !== null">
                Kết quả cuối lộ trình:
                <strong class="text-success">{{ overview.DangKyLoTrinh[0].KetQuaTongThe }}</strong>
              </div>
            </div>

            <div class="grid sm:grid-cols-3 gap-3">
              <div
                v-for="step in overview.TienDoLoTrinh"
                :key="step.MaKhoaHoc"
                class="p-3 rounded-lg border border-[var(--va-background-border)]"
              >
                <div class="flex justify-between items-center mb-1">
                  <span class="text-xs font-semibold text-[var(--va-secondary)]">Cấp {{ step.ThuTu }}</span>
                  <VaBadge :text="courseProgressLabel(step.TrangThai)" :color="courseProgressColor(step.TrangThai)" />
                </div>
                <div class="font-bold text-sm">{{ step.TenKhoaHoc }}</div>
                <div v-if="step.TenLop" class="text-xs text-[var(--va-secondary)] mt-1">Lớp: {{ step.TenLop }}</div>
              </div>
            </div>
          </VaCardContent>
        </VaCard>

        <VaTabs v-model="activeTab">
          <template #tabs>
            <VaTab name="schedule">Lịch học & Điểm danh</VaTab>
            <VaTab name="grades">Điểm kỹ năng & Nhận xét</VaTab>
            <VaTab name="tuitions">Lịch sử học phí</VaTab>
          </template>
        </VaTabs>

        <VaCard v-if="activeTab === 'schedule'">
          <VaCardContent>
            <VaDataTable :items="overview.LichHocVaDiemDanh" :columns="schedCols" no-data-html="Chưa có lịch học">
              <template #cell(NgayHoc)="{ rowData }">{{ formatDate(rowData.NgayHoc) }}</template>
              <template #cell(Gio)="{ rowData }">{{ rowData.GioBatDau }} - {{ rowData.GioKetThuc }}</template>
              <template #cell(TrangThaiDiemDanh)="{ rowData }">
                <VaBadge :text="attLabel(rowData.TrangThaiDiemDanh)" :color="attColor(rowData.TrangThaiDiemDanh)" />
              </template>
            </VaDataTable>
          </VaCardContent>
        </VaCard>

        <VaCard v-else-if="activeTab === 'grades'">
          <VaCardContent class="space-y-3">
            <div v-if="overview.LopVaKetQua.length === 0" class="text-sm text-[var(--va-secondary)]">
              Chưa có lớp học nào.
            </div>
            <div
              v-for="item in overview.LopVaKetQua"
              :key="item.MaGhiDanh"
              class="p-4 rounded-lg border border-[var(--va-background-border)] space-y-2"
            >
              <div class="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <div class="font-bold">{{ item.TenKhoaHoc }} ({{ item.TenLop }})</div>
                  <div class="text-xs text-[var(--va-secondary)]">Giảng viên: {{ item.TenGiangVien }}</div>
                </div>
                <VaBadge
                  :text="item.KetQua === 'DAT' ? 'Đạt' : item.KetQua === 'CHUA_DAT' ? 'Chưa đạt' : 'Chưa xét'"
                  :color="item.KetQua === 'DAT' ? 'success' : item.KetQua === 'CHUA_DAT' ? 'danger' : 'info'"
                />
              </div>
              <div
                class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm bg-[var(--va-background-element)] p-2.5 rounded"
              >
                <div>
                  Nghe: <strong>{{ item.DiemNghe ?? '—' }}</strong>
                </div>
                <div>
                  Nói: <strong>{{ item.DiemNoi ?? '—' }}</strong>
                </div>
                <div>
                  Đọc: <strong>{{ item.DiemDoc ?? '—' }}</strong>
                </div>
                <div>
                  Viết: <strong>{{ item.DiemViet ?? '—' }}</strong>
                </div>
              </div>
              <div v-if="item.NhanXet" class="text-sm text-[var(--va-secondary)]">
                Nhận xét: <em>{{ item.NhanXet }}</em>
              </div>
            </div>
          </VaCardContent>
        </VaCard>

        <VaCard v-else>
          <VaCardContent>
            <VaDataTable :items="overview.HocPhi" :columns="txCols" no-data-html="Chưa có giao dịch học phí">
              <template #cell(SoTien)="{ rowData }">{{ formatCurrency(rowData.SoTien) }}</template>
              <template #cell(NgayGiaoDich)="{ rowData }">{{ formatDateTime(rowData.NgayGiaoDich) }}</template>
            </VaDataTable>
          </VaCardContent>
        </VaCard>
      </div>
    </VaInnerLoading>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatCurrency, formatDate, formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const loading = ref(false)
const overview = ref<any>(null)
const activeTab = ref('schedule')

const schedCols = [
  { key: 'TenLop', label: 'Lớp' },
  { key: 'BuoiThu', label: 'Buổi' },
  { key: 'NgayHoc', label: 'Ngày' },
  { key: 'Gio', label: 'Giờ' },
  { key: 'TenPhong', label: 'Phòng' },
  { key: 'LoaiBuoi', label: 'Loại buổi' },
  { key: 'TrangThaiDiemDanh', label: 'Điểm danh' },
]

const txCols = [
  { key: 'SoBienLai', label: 'Số biên lai' },
  { key: 'TenLoTrinh', label: 'Lộ trình' },
  { key: 'LoaiGiaoDich', label: 'Loại giao dịch' },
  { key: 'HinhThuc', label: 'Hình thức' },
  { key: 'SoTien', label: 'Số tiền' },
  { key: 'NgayGiaoDich', label: 'Ngày giao dịch' },
]

const courseProgressLabel = (s: string) => {
  if (s === 'MIEN_HOC') return 'Miễn học'
  if (s === 'DA_HOAN_THANH') return 'Đã hoàn thành'
  if (s === 'DANG_HOC') return 'Đang học'
  if (s === 'DA_THOI_HOC') return 'Đã thôi học'
  return 'Chưa học'
}
const courseProgressColor = (s: string) => {
  if (s === 'MIEN_HOC') return 'info'
  if (s === 'DA_HOAN_THANH') return 'success'
  if (s === 'DANG_HOC') return 'primary'
  return 'secondary'
}
const attLabel = (s: string) => {
  if (s === 'CO_MAT') return 'Có mặt'
  if (s === 'DI_TRE') return 'Đi trễ'
  if (s === 'VANG_CO_PHEP') return 'Vắng có phép'
  if (s === 'VANG_KHONG_PHEP') return 'Vắng không phép'
  return 'Chưa điểm danh'
}
const attColor = (s: string) => {
  if (s === 'CO_MAT') return 'success'
  if (s === 'DI_TRE') return 'warning'
  if (s === 'VANG_CO_PHEP') return 'info'
  if (s === 'VANG_KHONG_PHEP') return 'danger'
  return 'secondary'
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.get('/student/overview')
    overview.value = res.data
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
})
</script>
