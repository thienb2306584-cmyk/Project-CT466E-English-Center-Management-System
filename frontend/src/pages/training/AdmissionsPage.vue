<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Tiếp nhận giữ chỗ, Hồ sơ học viên & Kiểm tra đầu vào</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Quản lý phiếu giữ chỗ, hồ sơ học viên và nhập điểm đầu vào 2 hoặc 4 kỹ năng
      </p>
    </div>

    <VaTabs v-model="activeTab">
      <template #tabs>
        <VaTab name="reservations">Phiếu giữ chỗ</VaTab>
        <VaTab name="students">Hồ sơ học viên </VaTab>
        <VaTab name="placement">Kiểm tra đầu vào </VaTab>
      </template>
    </VaTabs>

    <VaCard v-if="activeTab === 'reservations'">
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-3 gap-3">
          <VaInput v-model="resvSearch" label="Tìm phiếu" placeholder="Mã phiếu, SĐT, họ tên..." clearable />
          <VaSelect
            v-model="resvStatus"
            :options="[
              { value: '', text: 'Tất cả trạng thái' },
              { value: 'CHO_KIEM_TRA', text: 'Chờ kiểm tra' },
              { value: 'DA_TIEP_NHAN', text: 'Đã tiếp nhận' },
              { value: 'HET_HIEU_LUC', text: 'Hết hiệu lực' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchReservations">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable
          :items="reservations"
          :columns="resvColumns"
          :loading="loading"
          no-data-html="Không có phiếu giữ chỗ"
        >
          <template #cell(HoTen)="{ rowData }">
            <div class="font-semibold">{{ rowData.HoTen }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaGiuCho }} • {{ rowData.SoDienThoai }}</div>
          </template>
          <template #cell(HanKiemTra)="{ rowData }">{{ formatDate(rowData.HanKiemTra) }}</template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge :text="resvStatusLabel(rowData.TrangThai)" :color="resvStatusColor(rowData.TrangThai)" />
          </template>
          <template #cell(actions)="{ rowData }">
            <VaButton
              v-if="rowData.TrangThai === 'CHO_KIEM_TRA'"
              size="small"
              color="primary"
              icon="how_to_reg"
              @click="receiveReservation(rowData)"
            >
              Tiếp nhận
            </VaButton>
            <span v-else class="text-xs text-[var(--va-secondary)]">—</span>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaCard v-else-if="activeTab === 'students'">
      <VaCardContent class="space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <VaInput v-model="stuSearch" placeholder="Tìm mã HV, họ tên, SĐT..." clearable class="w-full sm:w-80" />
          <VaButton color="primary" icon="person_add" @click="openCreateStudent()">Thêm hồ sơ học viên</VaButton>
        </div>

        <VaDataTable :items="students" :columns="stuColumns" :loading="loading" no-data-html="Chưa có học viên">
          <template #cell(HoTen)="{ rowData }">
            <div class="font-semibold">{{ rowData.HoTen }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaHocVien }}</div>
          </template>
          <template #cell(TaiKhoan)="{ rowData }">
            <VaBadge v-if="rowData.TenDangNhap" :text="rowData.TenDangNhap" color="success" />
            <span v-else class="text-xs text-[var(--va-secondary)]">Chưa cấp</span>
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex gap-1.5">
              <VaButton size="small" preset="secondary" color="info" icon="quiz" @click="openTestForStudent(rowData)">
                Nhập đầu vào
              </VaButton>
              <VaButton size="small" preset="secondary" icon="edit" @click="openEditStudent(rowData)" />
              <VaButton
                size="small"
                preset="secondary"
                color="danger"
                icon="delete"
                @click="openDeleteStudent(rowData)"
              />
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaCard v-else>
      <VaCardContent class="space-y-4">
        <div class="flex justify-between items-center">
          <div class="text-sm text-[var(--va-secondary)]">
            Hỗ trợ linh hoạt chế độ <strong>4 kỹ năng</strong> (IELTS/Giao tiếp thang 9.0-10) và
            <strong>2 kỹ năng</strong> (TOEIC thang 990).
          </div>
          <VaButton color="primary" icon="add" @click="openCreateTest()">Nhập kết quả đầu vào</VaButton>
        </div>

        <VaDataTable
          :items="placementTests"
          :columns="testColumns"
          :loading="loading"
          no-data-html="Chưa có bài kiểm tra đầu vào"
        >
          <template #cell(TenHocVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenHocVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaKetQuaDauVao }} • {{ rowData.MaHocVien }}</div>
          </template>
          <template #cell(CheDo)="{ rowData }">
            <VaBadge
              :text="rowData.CheDo === '2_KY_NANG' ? '2 kỹ năng' : '4 kỹ năng'"
              :color="rowData.CheDo === '2_KY_NANG' ? 'info' : 'primary'"
            />
          </template>
          <template #cell(DiemChiTiet)="{ rowData }">
            <span class="text-xs">
              Nghe: <strong>{{ rowData.DiemNghe }}</strong> | Đọc: <strong>{{ rowData.DiemDoc }}</strong>
              <template v-if="rowData.CheDo === '4_KY_NANG'">
                | Nói: <strong>{{ rowData.DiemNoi }}</strong> | Viết: <strong>{{ rowData.DiemViet }}</strong>
              </template>
            </span>
          </template>
          <template #cell(DiemXetDauVao)="{ rowData }">
            <VaBadge :text="String(rowData.DiemXetDauVao)" color="success" />
          </template>
          <template #cell(NgayKiemTra)="{ rowData }">{{ formatDate(rowData.NgayKiemTra) }}</template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal
      v-model="showStuModal"
      :title="stuEdit ? 'Cập nhật hồ sơ học viên' : 'Tạo hồ sơ học viên mới'"
      hide-default-actions
    >
      <form class="space-y-3" @submit.prevent="submitStudent">
        <VaAlert v-if="pendingReservationId" color="info" class="text-xs">
          Đang chuyển thông tin từ phiếu giữ chỗ <strong>{{ pendingReservationId }}</strong
          >.
        </VaAlert>
        <VaAlert v-if="duplicateWarning" color="warning" class="text-xs">
          {{ duplicateWarning.message }}
          <div class="mt-2">
            <VaButton size="small" preset="secondary" @click="switchToExistingStudent">
              Mở hồ sơ hiện có ({{ duplicateWarning.existingStudent.mahocvien }})
            </VaButton>
          </div>
        </VaAlert>
        <VaInput v-model="stuForm.HoTen" label="Họ và tên *" required />
        <div class="grid sm:grid-cols-2 gap-3">
          <VaInput v-model="stuForm.SoDienThoai" label="Số điện thoại *" required />
          <VaInput v-model="stuForm.Email" label="Email" type="email" />
          <VaInput v-model="stuForm.NgaySinh" label="Ngày sinh" type="date" />
          <VaSelect
            v-model="stuForm.GioiTinh"
            :options="[
              { value: 'NAM', text: 'Nam' },
              { value: 'NU', text: 'Nữ' },
              { value: 'KHAC', text: 'Khác' },
            ]"
            value-by="value"
            text-by="text"
            label="Giới tính"
          />
        </div>
        <VaInput v-model="stuForm.DiaChi" label="Địa chỉ" />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showStuModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">{{ stuEdit ? 'Lưu thay đổi' : 'Tạo hồ sơ' }}</VaButton>
        </div>
      </form>
    </VaModal>

    <VaModal v-model="showStuDelModal" title="Xóa mềm hồ sơ học viên" hide-default-actions size="small">
      <div class="space-y-3">
        <p class="text-sm">
          Xóa mềm học viên <strong>{{ deletingStu?.HoTen }}</strong
          >:
        </p>
        <VaTextarea v-model="stuDelReason" label="Lý do xóa *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showStuDelModal = false">Hủy</VaButton>
          <VaButton color="danger" :loading="saving" @click="confirmDeleteStudent">Xác nhận xóa</VaButton>
        </div>
      </div>
    </VaModal>

    <VaModal
      v-model="showTestModal"
      title="Nhập kết quả kiểm tra đầu vào & Gợi ý khóa học"
      hide-default-actions
      size="medium"
    >
      <form class="space-y-4" @submit.prevent="submitTest">
        <div class="grid sm:grid-cols-2 gap-3">
          <VaSelect
            v-model="testForm.MaHocVien"
            :options="studentOptions"
            value-by="value"
            text-by="text"
            label="Học viên *"
            searchable
          />
          <VaInput v-model="testForm.NgayKiemTra" type="date" label="Ngày kiểm tra *" required />
        </div>

        <div>
          <div class="text-xs font-semibold uppercase text-[var(--va-primary)] mb-2">Chế độ nhập điểm *</div>
          <div class="flex flex-wrap gap-4">
            <VaRadio v-model="skillMode" option="4_KY_NANG" label="4 kỹ năng (Nghe, Nói, Đọc, Viết)" />
            <VaRadio v-model="skillMode" option="2_KY_NANG" label="2 kỹ năng (Nghe, Đọc)" />
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <VaInput
            v-model.number="testForm.DiemNghe"
            type="number"
            step="0.5"
            min="0"
            max="990"
            label="Điểm Nghe *"
            required
          />
          <VaInput
            v-model.number="testForm.DiemNoi"
            type="number"
            step="0.5"
            min="0"
            max="990"
            label="Điểm Nói"
            :disabled="skillMode === '2_KY_NANG'"
            :required="skillMode === '4_KY_NANG'"
          />
          <VaInput
            v-model.number="testForm.DiemDoc"
            type="number"
            step="0.5"
            min="0"
            max="990"
            label="Điểm Đọc *"
            required
          />
          <VaInput
            v-model.number="testForm.DiemViet"
            type="number"
            step="0.5"
            min="0"
            max="990"
            label="Điểm Viết"
            :disabled="skillMode === '2_KY_NANG'"
            :required="skillMode === '4_KY_NANG'"
          />
        </div>

        <div class="flex items-center justify-between gap-2">
          <VaButton preset="secondary" icon="auto_awesome" @click="previewSuggestion"> Xem gợi ý khóa học </VaButton>
          <span v-if="testForm.MaGiuCho" class="text-xs text-[var(--va-secondary)]">
            Liên kết phiếu giữ chỗ: <strong>{{ testForm.MaGiuCho }}</strong>
          </span>
        </div>

        <VaAlert v-if="suggestionPreview" color="info">
          <div class="font-semibold mb-1">
            Điểm xét đầu vào: <strong>{{ suggestionPreview.DiemXetDauVao }}</strong> ({{
              suggestionPreview.CheDo === '2_KY_NANG' ? 'Tổng 2 kỹ năng' : 'Trung bình 4 kỹ năng'
            }})
          </div>
          <ul class="list-disc pl-5 text-sm space-y-0.5">
            <li v-for="g in suggestionPreview.GoiYTheoLoTrinh" :key="g.MaLoTrinh">
              {{ g.MaLoTrinh }}: Gợi ý bắt đầu từ <strong>{{ g.TenKhoaHoc }}</strong> (Cấp {{ g.ThuTu }} - Tối thiểu
              {{ g.DiemDauVaoToiThieu }})
            </li>
          </ul>
        </VaAlert>

        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showTestModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu kết quả đầu vào</VaButton>
        </div>
      </form>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const activeTab = ref('reservations')
const loading = ref(false)
const saving = ref(false)

const reservations = ref<any[]>([])
const resvSearch = ref('')
const resvStatus = ref('')
const resvColumns = [
  { key: 'HoTen', label: 'Khách hàng / Mã phiếu' },
  { key: 'TenKhoaHoc', label: 'Khóa quan tâm' },
  { key: 'HanKiemTra', label: 'Hạn kiểm tra' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const students = ref<any[]>([])
const stuSearch = ref('')
const showStuModal = ref(false)
const stuEdit = ref(false)
const pendingReservationId = ref('')
const duplicateWarning = ref<any>(null)
const stuForm = ref({ MaHocVien: '', HoTen: '', NgaySinh: '', GioiTinh: 'NAM', SoDienThoai: '', Email: '', DiaChi: '' })
const showStuDelModal = ref(false)
const deletingStu = ref<any>(null)
const stuDelReason = ref('')
const stuColumns = [
  { key: 'HoTen', label: 'Học viên' },
  { key: 'SoDienThoai', label: 'Số điện thoại' },
  { key: 'Email', label: 'Email' },
  { key: 'TaiKhoan', label: 'Tài khoản' },
  { key: 'actions', label: 'Thao tác' },
]

const placementTests = ref<any[]>([])
const showTestModal = ref(false)
const skillMode = ref<'4_KY_NANG' | '2_KY_NANG'>('4_KY_NANG')
const suggestionPreview = ref<any>(null)
const testForm = ref<{
  MaHocVien: string
  MaGiuCho: string
  NgayKiemTra: string
  DiemNghe: number | null
  DiemNoi: number | null
  DiemDoc: number | null
  DiemViet: number | null
}>({
  MaHocVien: '',
  MaGiuCho: '',
  NgayKiemTra: new Date().toISOString().slice(0, 10),
  DiemNghe: 0,
  DiemNoi: 0,
  DiemDoc: 0,
  DiemViet: 0,
})
const testColumns = [
  { key: 'TenHocVien', label: 'Học viên / Mã KQ' },
  { key: 'CheDo', label: 'Chế độ' },
  { key: 'DiemChiTiet', label: 'Điểm thành phần' },
  { key: 'DiemXetDauVao', label: 'Điểm xét' },
  { key: 'NgayKiemTra', label: 'Ngày kiểm tra' },
]

const studentOptions = computed(() =>
  students.value.map((s) => ({ value: s.MaHocVien, text: `${s.HoTen} (${s.MaHocVien} - ${s.SoDienThoai})` })),
)

const resvStatusLabel = (s: string) =>
  s === 'CHO_KIEM_TRA' ? 'Chờ kiểm tra' : s === 'DA_TIEP_NHAN' ? 'Đã tiếp nhận' : 'Hết hiệu lực'
const resvStatusColor = (s: string) => (s === 'CHO_KIEM_TRA' ? 'info' : s === 'DA_TIEP_NHAN' ? 'success' : 'danger')

watch(skillMode, (mode) => {
  if (mode === '2_KY_NANG') {
    testForm.value.DiemNoi = null
    testForm.value.DiemViet = null
  } else {
    testForm.value.DiemNoi = testForm.value.DiemNoi ?? 0
    testForm.value.DiemViet = testForm.value.DiemViet ?? 0
  }
})

const fetchReservations = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/reservations', {
      params: { search: resvSearch.value, trangThai: resvStatus.value },
    })
    reservations.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchStudents = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/students', { params: { search: stuSearch.value } })
    students.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchTests = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/placement-tests')
    placementTests.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const receiveReservation = async (row: any) => {
  try {
    const res = await api.post(`/training/reservations/${row.MaGiuCho}/receive`)
    await fetchReservations()
    if (res.data?.expired) {
      notify({ message: res.message, color: 'warning' })
      openCreateStudent()
      return
    }
    notify({ message: res.message, color: 'success' })
    pendingReservationId.value = res.data.MaGiuCho
    openCreateStudent({
      HoTen: res.data.HoTen,
      SoDienThoai: res.data.SoDienThoai,
      Email: res.data.Email || '',
    })
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  }
}

const openCreateStudent = (prefill: any = null) => {
  stuEdit.value = false
  duplicateWarning.value = null
  if (!prefill) pendingReservationId.value = ''
  stuForm.value = {
    MaHocVien: '',
    HoTen: prefill?.HoTen || '',
    NgaySinh: '',
    GioiTinh: 'NAM',
    SoDienThoai: prefill?.SoDienThoai || '',
    Email: prefill?.Email || '',
    DiaChi: '',
  }
  showStuModal.value = true
}

const openEditStudent = (row: any) => {
  stuEdit.value = true
  duplicateWarning.value = null
  pendingReservationId.value = ''
  stuForm.value = {
    MaHocVien: row.MaHocVien,
    HoTen: row.HoTen || '',
    NgaySinh: row.NgaySinh ? String(row.NgaySinh).slice(0, 10) : '',
    GioiTinh: row.GioiTinh || 'NAM',
    SoDienThoai: row.SoDienThoai || '',
    Email: row.Email || '',
    DiaChi: row.DiaChi || '',
  }
  showStuModal.value = true
}

const switchToExistingStudent = () => {
  const existing = duplicateWarning.value?.existingStudent
  if (!existing) return
  const full = students.value.find((s) => s.MaHocVien === existing.mahocvien)
  if (full) {
    openEditStudent(full)
  } else {
    stuEdit.value = true
    stuForm.value.MaHocVien = existing.mahocvien
    duplicateWarning.value = null
  }
}

const submitStudent = async () => {
  saving.value = true
  duplicateWarning.value = null
  try {
    if (stuEdit.value) {
      const res = await api.put(`/training/students/${stuForm.value.MaHocVien}`, stuForm.value)
      notify({ message: res.message, color: 'success' })
      showStuModal.value = false
      await fetchStudents()
    } else {
      const res = await api.post('/training/students', stuForm.value)
      notify({ message: res.message, color: 'success' })
      showStuModal.value = false
      await fetchStudents()
      if (pendingReservationId.value) {
        openTestForStudent(res.data, pendingReservationId.value)
      }
    }
  } catch (err: any) {
    if (err.response?.status === 409 && err.response?.data?.data?.existingStudent) {
      duplicateWarning.value = {
        message: extractErrorMessage(err),
        existingStudent: err.response.data.data.existingStudent,
      }
    } else {
      notify({ message: extractErrorMessage(err), color: 'danger' })
    }
  } finally {
    saving.value = false
  }
}

const openDeleteStudent = (row: any) => {
  deletingStu.value = row
  stuDelReason.value = ''
  showStuDelModal.value = true
}

const confirmDeleteStudent = async () => {
  if (!stuDelReason.value.trim()) return notify({ message: 'Vui lòng nhập lý do', color: 'warning' })
  saving.value = true
  try {
    const res = await api.delete(`/training/students/${deletingStu.value.MaHocVien}`, {
      data: { LyDo: stuDelReason.value.trim() },
    })
    notify({ message: res.message, color: 'success' })
    showStuDelModal.value = false
    await fetchStudents()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openTestForStudent = (student: any, maGiuCho = '') => {
  openCreateTest(student.MaHocVien, maGiuCho)
}

const openCreateTest = (maHocVien = '', maGiuCho = '') => {
  skillMode.value = '4_KY_NANG'
  suggestionPreview.value = null
  testForm.value = {
    MaHocVien: maHocVien || students.value[0]?.MaHocVien || '',
    MaGiuCho: maGiuCho,
    NgayKiemTra: new Date().toISOString().slice(0, 10),
    DiemNghe: 0,
    DiemNoi: 0,
    DiemDoc: 0,
    DiemViet: 0,
  }
  showTestModal.value = true
}

const buildScorePayload = () => ({
  ...testForm.value,
  DiemNoi: skillMode.value === '2_KY_NANG' ? null : testForm.value.DiemNoi,
  DiemViet: skillMode.value === '2_KY_NANG' ? null : testForm.value.DiemViet,
})

const previewSuggestion = async () => {
  try {
    const res = await api.post('/training/placement-tests/suggest', buildScorePayload())
    suggestionPreview.value = res.data
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  }
}

const submitTest = async () => {
  saving.value = true
  try {
    const res = await api.post('/training/placement-tests', buildScorePayload())
    notify({ message: res.message, color: 'success' })
    showTestModal.value = false
    activeTab.value = 'placement'
    await fetchTests()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([resvSearch, resvStatus], fetchReservations)
watch(stuSearch, fetchStudents)
onMounted(() => {
  fetchReservations()
  fetchStudents()
  fetchTests()
})
</script>
