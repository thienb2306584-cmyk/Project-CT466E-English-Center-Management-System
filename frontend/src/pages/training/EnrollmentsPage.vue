<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Đăng ký lộ trình, Xếp lớp & Kết quả cuối lộ trình</h1>
        <p class="text-sm text-[var(--va-secondary)]">
          Lập đăng ký lộ trình, xếp lớp & cấp tài khoản học viên và ghi nhận điểm tổng thể
        </p>
      </div>
      <VaButton color="primary" icon="add" @click="openEnrollModal">Đăng ký lộ trình mới</VaButton>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-4 gap-3">
          <VaInput v-model="search" label="Tìm kiếm" placeholder="Mã ĐK, mã HV, họ tên..." clearable />
          <VaSelect
            v-model="feeFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái học phí' },
              { value: 'CHUA_DONG', text: 'Chưa đóng' },
              { value: 'DA_DONG_DU', text: 'Đã đóng đủ' },
              { value: 'DA_HOAN_HOC_PHI', text: 'Đã hoàn học phí' },
            ]"
            value-by="value"
            text-by="text"
            label="Học phí"
          />
          <VaSelect
            v-model="studyFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái học tập' },
              { value: 'CHO_THANH_TOAN', text: 'Chờ thanh toán' },
              { value: 'DANG_HOC', text: 'Đang học' },
              { value: 'HOAN_THANH', text: 'Hoàn thành' },
              { value: 'THOI_HOC', text: 'Thôi học' },
            ]"
            value-by="value"
            text-by="text"
            label="Học tập"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchEnrollments">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable :items="enrollments" :columns="columns" :loading="loading" no-data-html="Chưa có hồ sơ đăng ký">
          <template #cell(TenHocVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenHocVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaDangKy }} • {{ rowData.MaHocVien }}</div>
          </template>
          <template #cell(TenLoTrinh)="{ rowData }">
            <div>{{ rowData.TenLoTrinh }}</div>
            <div class="text-xs text-[var(--va-secondary)]">
              Bắt đầu: {{ rowData.TenKhoaBatDau }} (Cấp {{ rowData.ThuTuKhoaBatDau }})
            </div>
          </template>
          <template #cell(TongHocPhi)="{ rowData }">{{ formatCurrency(rowData.TongHocPhi) }}</template>
          <template #cell(TrangThaiHocPhi)="{ rowData }">
            <VaBadge
              :text="feeLabel(rowData.TrangThaiHocPhi)"
              :color="
                rowData.TrangThaiHocPhi === 'DA_DONG_DU'
                  ? 'success'
                  : rowData.TrangThaiHocPhi === 'CHUA_DONG'
                    ? 'warning'
                    : 'danger'
              "
            />
          </template>
          <template #cell(TrangThaiHocTap)="{ rowData }">
            <VaBadge :text="studyLabel(rowData.TrangThaiHocTap)" :color="studyColor(rowData.TrangThaiHocTap)" />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex flex-wrap gap-1.5">
              <VaButton
                v-if="['CHO_THANH_TOAN', 'DANG_HOC'].includes(rowData.TrangThaiHocTap)"
                size="small"
                color="primary"
                :disabled="rowData.TrangThaiHocPhi !== 'DA_DONG_DU'"
                @click="openPlacementModal(rowData)"
              >
                Xếp lớp
              </VaButton>
              <VaButton
                v-if="rowData.TrangThaiHocTap === 'DANG_HOC'"
                size="small"
                preset="secondary"
                color="success"
                @click="openFinalScoreModal(rowData)"
              >
                Điểm cuối LT
              </VaButton>
              <span v-if="rowData.KetQuaTongThe !== null" class="text-xs font-semibold text-success self-center">
                KQ: {{ rowData.KetQuaTongThe }}
              </span>
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal v-model="showEnrollModal" title="Đăng ký lộ trình học tập" hide-default-actions size="large">
      <form class="space-y-4" @submit.prevent="submitEnrollment">
        <div class="grid sm:grid-cols-2 gap-3">
          <VaSelect
            v-model="enrollForm.MaHocVien"
            :options="studentOptions"
            value-by="value"
            text-by="text"
            label="Học viên *"
            searchable
          />
          <VaSelect
            v-model="enrollForm.MaLoTrinh"
            :options="roadmapOptions"
            value-by="value"
            text-by="text"
            label="Lộ trình đào tạo *"
          />
        </div>

        <VaInnerLoading :loading="loadingPreview">
          <div v-if="previewData" class="space-y-3 bg-[var(--va-background-element)] p-4 rounded-lg">
            <div class="flex flex-wrap justify-between gap-2 text-sm">
              <div>
                Điểm xét đầu vào gần nhất:
                <strong>{{ previewData.DiemXetDauVao !== null ? previewData.DiemXetDauVao : 'Chưa kiểm tra' }}</strong>
              </div>
              <div>
                Khóa hệ thống gợi ý:
                <VaBadge :text="`${previewData.KhoaGoiY.TenKhoaHoc} (Cấp ${previewData.ThuTuGoiY})`" color="info" />
              </div>
            </div>

            <VaSelect
              v-model="enrollForm.ThuTuKhoaBatDau"
              :options="courseStartOptions"
              value-by="value"
              text-by="text"
              label="Chọn khóa học bắt đầu *"
            />

            <VaTextarea
              v-if="enrollForm.ThuTuKhoaBatDau !== previewData.ThuTuGoiY"
              v-model="enrollForm.LyDoChonKhoa"
              label="Lý do ghi đè khóa bắt đầu (Bắt buộc) *"
              placeholder="Ghi rõ lý do chọn khác với khóa hệ thống gợi ý..."
              required
            />

            <div class="text-sm space-y-1">
              <div v-for="c in previewData.DanhSachKhoa" :key="c.MaKhoaHoc" class="flex justify-between">
                <span :class="{ 'line-through opacity-50': c.DuocMien }"> Cấp {{ c.ThuTu }}: {{ c.TenKhoaHoc }} </span>
                <span class="font-semibold">
                  {{ c.DuocMien ? 'Miễn học' : formatCurrency(c.HocPhi) }}
                </span>
              </div>
              <div
                class="pt-2 border-t border-[var(--va-background-border)] flex justify-between text-base font-bold text-primary"
              >
                <span>Tổng học phí phải đóng một lần:</span>
                <span>{{ formatCurrency(previewData.TongHocPhi) }}</span>
              </div>
            </div>
          </div>
        </VaInnerLoading>

        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showEnrollModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving" :disabled="!previewData">Lưu đăng ký lộ trình</VaButton>
        </div>
      </form>
    </VaModal>

    <VaModal v-model="showPlaceModal" title="Xếp lớp & Ghi danh" hide-default-actions size="medium">
      <VaInnerLoading :loading="loadingPlaceInfo">
        <div v-if="placeInfo" class="space-y-4">
          <div class="text-sm bg-[var(--va-background-element)] p-3 rounded">
            <div>
              Học viên: <strong>{{ placeInfo.TenHocVien }}</strong> ({{ placeInfo.MaHocVien }})
            </div>
            <div v-if="placeInfo.DangHocLop" class="text-warning mt-1">
              Học viên đang theo học lớp <strong>{{ placeInfo.DangHocLop.TenLop }}</strong
              >.
            </div>
            <div v-else-if="placeInfo.KhoaHocCanXep" class="mt-1">
              Khóa học cần xếp tiếp theo: <strong class="text-primary">{{ placeInfo.KhoaHocCanXep.TenKhoaHoc }}</strong>
            </div>
            <div v-else-if="placeInfo.DaHoanThanhTatCaKhoa" class="text-success mt-1">
              Học viên đã hoàn thành tất cả các khóa trong lộ trình! Có thể nhập điểm tổng thể cuối lộ trình
            </div>
          </div>

          <div v-if="placeInfo.KhoaHocCanXep && !placeInfo.DangHocLop">
            <VaSelect
              v-if="placeInfo.LopConCho.length > 0"
              v-model="selectedPlaceClass"
              :options="placeClassOptions"
              value-by="value"
              text-by="text"
              label="Chọn lớp còn chỗ trống *"
            />
            <VaAlert v-else color="warning">
              Hiện chưa có lớp nào còn chỗ cho khóa học {{ placeInfo.KhoaHocCanXep.TenKhoaHoc }}. Vui lòng mở lớp mới!
            </VaAlert>
          </div>

          <div class="flex justify-end gap-2">
            <VaButton preset="secondary" @click="showPlaceModal = false">Đóng</VaButton>
            <VaButton
              v-if="placeInfo.KhoaHocCanXep && !placeInfo.DangHocLop && placeInfo.LopConCho.length > 0"
              color="primary"
              :loading="saving"
              @click="submitPlacement"
            >
              Xác nhận ghi danh
            </VaButton>
          </div>
        </div>
      </VaInnerLoading>
    </VaModal>

    <VaModal
      v-model="showAccountCreatedModal"
      title="Đã cấp tài khoản học viên tự động"
      hide-default-actions
      size="small"
    >
      <div v-if="createdAccountInfo" class="space-y-3">
        <VaAlert color="success">Ghi danh thành công và hệ thống đã cấp tài khoản cho học viên!</VaAlert>
        <div class="bg-[var(--va-background-element)] p-3 rounded text-sm space-y-1">
          <div>
            Tên đăng nhập: <strong class="text-primary">{{ createdAccountInfo.TenDangNhap }}</strong>
          </div>
          <div>
            Mật khẩu mặc định: <strong class="text-primary">{{ createdAccountInfo.MatKhauMacDinh }}</strong>
          </div>
        </div>
        <div class="flex justify-end">
          <VaButton color="primary" @click="showAccountCreatedModal = false">Đã ghi nhận</VaButton>
        </div>
      </div>
    </VaModal>

    <VaModal v-model="showFinalModal" title="Ghi nhận kết quả kiểm tra cuối lộ trình" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitFinalScore">
        <p class="text-sm">
          Học viên: <strong>{{ finalTarget?.TenHocVien }}</strong> ({{ finalTarget?.TenLoTrinh }})
        </p>
        <VaInput
          v-model.number="finalScore"
          type="number"
          step="0.5"
          min="0"
          max="990"
          label="Điểm kết quả tổng thể *"
          required
        />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showFinalModal = false">Hủy</VaButton>
          <VaButton type="submit" color="success" :loading="saving">Lưu kết quả & Hoàn thành</VaButton>
        </div>
      </form>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatCurrency, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const enrollments = ref<any[]>([])
const students = ref<any[]>([])
const roadmaps = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const feeFilter = ref('')
const studyFilter = ref('')

const showEnrollModal = ref(false)
const loadingPreview = ref(false)
const previewData = ref<any>(null)
const enrollForm = ref({ MaHocVien: '', MaLoTrinh: '', ThuTuKhoaBatDau: 1, LyDoChonKhoa: '' })

const showPlaceModal = ref(false)
const loadingPlaceInfo = ref(false)
const placeInfo = ref<any>(null)
const selectedPlaceClass = ref('')

const showAccountCreatedModal = ref(false)
const createdAccountInfo = ref<any>(null)

const showFinalModal = ref(false)
const finalTarget = ref<any>(null)
const finalScore = ref<number | null>(null)

const columns = [
  { key: 'TenHocVien', label: 'Học viên / Mã ĐK' },
  { key: 'TenLoTrinh', label: 'Lộ trình & Khóa bắt đầu' },
  { key: 'TongHocPhi', label: 'Tổng học phí' },
  { key: 'TrangThaiHocPhi', label: 'Học phí' },
  { key: 'TrangThaiHocTap', label: 'Học tập' },
  { key: 'actions', label: 'Thao tác' },
]

const studentOptions = computed(() =>
  students.value.map((s) => ({ value: s.MaHocVien, text: `${s.HoTen} (${s.MaHocVien} - ${s.SoDienThoai})` })),
)
const roadmapOptions = computed(() =>
  roadmaps.value.filter((r) => r.TrangThai === 'DANG_MO').map((r) => ({ value: r.MaLoTrinh, text: r.TenLoTrinh })),
)
const courseStartOptions = computed(() =>
  (previewData.value?.DanhSachKhoa || []).map((c: any) => ({
    value: c.ThuTu,
    text: `Cấp ${c.ThuTu}: ${c.TenKhoaHoc} (Tối thiểu ${c.DiemDauVaoToiThieu})`,
  })),
)
const placeClassOptions = computed(() =>
  (placeInfo.value?.LopConCho || []).map((c: any) => ({
    value: c.MaLop,
    text: `${c.TenLop} - ${c.LichHocTuan} (${c.SiSoHienTai}/${c.SiSoToiDa} HV)`,
  })),
)

const feeLabel = (s: string) => (s === 'DA_DONG_DU' ? 'Đã đóng đủ' : s === 'CHUA_DONG' ? 'Chưa đóng' : 'Đã hoàn phí')
const studyLabel = (s: string) => {
  if (s === 'CHO_THANH_TOAN') return 'Chờ thanh toán'
  if (s === 'DANG_HOC') return 'Đang học'
  if (s === 'HOAN_THANH') return 'Hoàn thành'
  return 'Thôi học'
}
const studyColor = (s: string) => {
  if (s === 'CHO_THANH_TOAN') return 'warning'
  if (s === 'DANG_HOC') return 'info'
  if (s === 'HOAN_THANH') return 'success'
  return 'danger'
}

const fetchEnrollments = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/enrollments', {
      params: { search: search.value, trangThaiHocPhi: feeFilter.value, trangThaiHocTap: studyFilter.value },
    })
    enrollments.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchMeta = async () => {
  const [sRes, rRes] = await Promise.all([api.get('/training/students'), api.get('/training/roadmaps')])
  students.value = sRes.data || []
  roadmaps.value = rRes.data || []
}

const openEnrollModal = () => {
  previewData.value = null
  enrollForm.value = {
    MaHocVien: students.value[0]?.MaHocVien || '',
    MaLoTrinh: roadmapOptions.value[0]?.value || '',
    ThuTuKhoaBatDau: 1,
    LyDoChonKhoa: '',
  }
  showEnrollModal.value = true
  loadEnrollmentPreview()
}

const loadEnrollmentPreview = async (keepOrder = false) => {
  if (!enrollForm.value.MaHocVien || !enrollForm.value.MaLoTrinh) return
  loadingPreview.value = true
  try {
    const res = await api.get('/training/enrollments/preview', {
      params: {
        maHocVien: enrollForm.value.MaHocVien,
        maLoTrinh: enrollForm.value.MaLoTrinh,
        thuTuChon: keepOrder ? enrollForm.value.ThuTuKhoaBatDau : undefined,
      },
    })
    previewData.value = res.data
    if (!keepOrder) {
      enrollForm.value.ThuTuKhoaBatDau = res.data.ThuTuGoiY
    }
  } catch (err) {
    previewData.value = null
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingPreview.value = false
  }
}

watch(
  () => [enrollForm.value.MaHocVien, enrollForm.value.MaLoTrinh],
  () => {
    if (showEnrollModal.value) loadEnrollmentPreview(false)
  },
)
watch(
  () => enrollForm.value.ThuTuKhoaBatDau,
  () => {
    if (showEnrollModal.value && previewData.value) loadEnrollmentPreview(true)
  },
)

const submitEnrollment = async () => {
  saving.value = true
  try {
    const res = await api.post('/training/enrollments', {
      ...enrollForm.value,
      MaKetQuaDauVao: previewData.value?.MaKetQuaDauVao || null,
    })
    notify({ message: res.message, color: 'success' })
    showEnrollModal.value = false
    await fetchEnrollments()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openPlacementModal = async (row: any) => {
  showPlaceModal.value = true
  loadingPlaceInfo.value = true
  placeInfo.value = null
  selectedPlaceClass.value = ''
  try {
    const res = await api.get(`/training/enrollments/${row.MaDangKy}/placement-info`)
    placeInfo.value = res.data
    if (res.data?.LopConCho?.length) {
      selectedPlaceClass.value = res.data.LopConCho[0].MaLop
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
    showPlaceModal.value = false
  } finally {
    loadingPlaceInfo.value = false
  }
}

const submitPlacement = async () => {
  if (!selectedPlaceClass.value) return notify({ message: 'Vui lòng chọn lớp học', color: 'warning' })
  saving.value = true
  try {
    const res = await api.post('/training/class-placements', {
      MaDangKy: placeInfo.value.MaDangKy,
      MaLop: selectedPlaceClass.value,
    })
    notify({ message: res.message, color: 'success' })
    showPlaceModal.value = false
    if (res.data?.taiKhoanMoi) {
      createdAccountInfo.value = res.data.taiKhoanMoi
      showAccountCreatedModal.value = true
    }
    await fetchEnrollments()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openFinalScoreModal = (row: any) => {
  finalTarget.value = row
  finalScore.value = row.KetQuaTongThe ?? 0
  showFinalModal.value = true
}

const submitFinalScore = async () => {
  saving.value = true
  try {
    const res = await api.put(`/training/enrollments/${finalTarget.value.MaDangKy}/final-result`, {
      KetQuaTongThe: finalScore.value,
    })
    notify({ message: res.message, color: 'success' })
    showFinalModal.value = false
    await fetchEnrollments()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([search, feeFilter, studyFilter], fetchEnrollments)
onMounted(() => {
  fetchMeta()
  fetchEnrollments()
})
</script>
