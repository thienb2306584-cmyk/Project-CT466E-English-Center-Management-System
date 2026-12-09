<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Quản lý Lớp học & Lịch buổi học</h1>
        <p class="text-sm text-[var(--va-secondary)]">
          Mở lớp tự động sinh lịch kiểm tra xung đột phòng/giảng viên (UC14) & Báo nghỉ/Dạy bù/Dạy thay (UC16)
        </p>
      </div>
      <VaButton color="primary" icon="add" @click="openCreateClass">Mở lớp học mới</VaButton>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-3 gap-3">
          <VaInput v-model="search" label="Tìm lớp học" placeholder="Mã lớp, tên lớp..." clearable />
          <VaSelect
            v-model="statusFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái' },
              { value: 'SAP_MO', text: 'Sắp mở' },
              { value: 'DANG_HOC', text: 'Đang học' },
              { value: 'DA_KET_THUC', text: 'Đã kết thúc' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchClasses">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable :items="classes" :columns="columns" :loading="loading" no-data-html="Chưa có lớp học">
          <template #cell(TenLop)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenLop }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaLop }} • {{ rowData.TenKhoaHoc }}</div>
          </template>
          <template #cell(ThoiGian)="{ rowData }">
            <div class="text-sm">{{ rowData.LichHocTuan }}</div>
            <div class="text-xs text-[var(--va-secondary)]">
              {{ formatDate(rowData.NgayBatDau) }} → {{ formatDate(rowData.NgayKetThuc) }}
            </div>
          </template>
          <template #cell(SiSo)="{ rowData }">
            <VaBadge :text="`${rowData.SiSoHienTai}/${rowData.SiSoToiDa}`" color="info" />
          </template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge :text="statusLabel(rowData.TrangThai)" :color="statusColor(rowData.TrangThai)" />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex gap-1.5">
              <VaButton size="small" preset="secondary" icon="calendar_month" @click="openSchedules(rowData)">
                Buổi học
              </VaButton>
              <VaButton size="small" preset="secondary" icon="edit" @click="openEditClass(rowData)" />
              <VaButton
                v-if="rowData.TrangThai === 'SAP_MO' && rowData.SiSoHienTai === 0"
                size="small"
                preset="secondary"
                color="danger"
                icon="delete"
                @click="openDeleteClass(rowData)"
              />
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <!-- Modal Mở lớp mới (UC14) -->
    <VaModal v-model="showCreateModal" title="Mở lớp học mới & Tự động sinh lịch" hide-default-actions size="large">
      <form class="space-y-4" @submit.prevent="submitCreateClass">
        <div class="grid sm:grid-cols-2 gap-3">
          <VaSelect
            v-model="classForm.MaKhoaHoc"
            :options="courseOptions"
            value-by="value"
            text-by="text"
            label="Khóa học *"
          />
          <VaInput v-model="classForm.TenLop" label="Tên lớp học *" placeholder="VD: IELTS-Inter-K15" required />
          <VaSelect
            v-model="classForm.MaPhong"
            :options="roomOptions"
            value-by="value"
            text-by="text"
            label="Phòng học *"
          />
          <VaSelect
            v-model="classForm.MaGiangVien"
            :options="instructorOptions"
            value-by="value"
            text-by="text"
            label="Giảng viên chính *"
          />
          <VaInput v-model.number="classForm.SiSoToiDa" type="number" min="1" label="Sĩ số tối đa *" required />
          <VaInput v-model="classForm.NgayBatDau" type="date" label="Ngày khai giảng *" required />
          <VaInput v-model="classForm.GioBatDau" type="time" label="Giờ bắt đầu *" required />
          <VaInput v-model="classForm.GioKetThuc" type="time" label="Giờ kết thúc *" required />
        </div>

        <div>
          <div class="text-xs font-semibold uppercase text-[var(--va-primary)] mb-2">Chọn các thứ học trong tuần *</div>
          <div class="flex flex-wrap gap-3">
            <VaCheckbox
              v-for="d in weekdayOptions"
              :key="d.value"
              :model-value="classForm.ThuTrongTuan.includes(d.value)"
              :label="d.label"
              @update:modelValue="(checked) => toggleWeekday(d.value, checked)"
            />
          </div>
        </div>

        <VaAlert v-if="conflictError" color="danger">
          {{ conflictError }}
        </VaAlert>

        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showCreateModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Kiểm tra trùng lịch & Mở lớp</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Sửa trạng thái lớp -->
    <VaModal v-model="showEditModal" title="Cập nhật thông tin lớp học" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitEditClass">
        <VaInput v-model="editForm.TenLop" label="Tên lớp *" required />
        <VaInput v-model.number="editForm.SiSoToiDa" type="number" min="1" label="Sĩ số tối đa *" required />
        <VaSelect
          v-model="editForm.TrangThai"
          :options="[
            { value: 'SAP_MO', text: 'Sắp mở' },
            { value: 'DANG_HOC', text: 'Đang học' },
            { value: 'DA_KET_THUC', text: 'Đã kết thúc' },
          ]"
          value-by="value"
          text-by="text"
          label="Trạng thái"
        />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showEditModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Hủy lớp -->
    <VaModal v-model="showDeleteModal" title="Hủy / Xóa mềm lớp học" hide-default-actions size="small">
      <div class="space-y-3">
        <p class="text-sm">Xác nhận hủy lớp <strong>{{ deletingClass?.TenLop }}</strong>:</p>
        <VaTextarea v-model="deleteReason" label="Lý do hủy lớp *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showDeleteModal = false">Hủy</VaButton>
          <VaButton color="danger" :loading="saving" @click="confirmDeleteClass">Xác nhận hủy</VaButton>
        </div>
      </div>
    </VaModal>

    <!-- Modal Chi tiết buổi học & UC16 -->
    <VaModal v-model="showScheduleModal" :title="`Lịch buổi học - ${activeClass?.TenLop || ''}`" size="large" hide-default-actions>
      <VaInnerLoading :loading="loadingSchedules">
        <VaDataTable :items="schedules" :columns="scheduleColumns" no-data-html="Chưa có lịch học">
          <template #cell(BuoiThu)="{ rowData }">Buổi {{ rowData.BuoiThu }}</template>
          <template #cell(NgayHoc)="{ rowData }">{{ formatDate(rowData.NgayHoc) }}</template>
          <template #cell(Gio)="{ rowData }">{{ rowData.GioBatDau }} - {{ rowData.GioKetThuc }}</template>
          <template #cell(LoaiBuoi)="{ rowData }">
            <VaBadge :text="sessionTypeLabel(rowData.LoaiBuoi)" :color="sessionTypeColor(rowData.LoaiBuoi)" />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex flex-wrap gap-1">
              <VaButton
                v-if="rowData.LoaiBuoi !== 'BAO_NGHI'"
                size="small"
                preset="secondary"
                color="warning"
                @click="openLeave(rowData)"
              >
                Báo nghỉ
              </VaButton>
              <VaButton size="small" preset="secondary" color="info" @click="openMakeup(rowData)">
                Dạy bù
              </VaButton>
              <VaButton
                v-if="rowData.LoaiBuoi !== 'BAO_NGHI'"
                size="small"
                preset="secondary"
                @click="openSubstitute(rowData)"
              >
                Dạy thay
              </VaButton>
            </div>
          </template>
        </VaDataTable>
      </VaInnerLoading>
      <div class="flex justify-end mt-4">
        <VaButton preset="secondary" @click="showScheduleModal = false">Đóng</VaButton>
      </div>
    </VaModal>

    <!-- Modal Báo nghỉ -->
    <VaModal v-model="showLeaveModal" title="Báo nghỉ buổi học" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitLeave">
        <p class="text-sm">Buổi {{ activeSession?.BuoiThu }} ({{ formatDate(activeSession?.NgayHoc) }})</p>
        <VaTextarea v-model="leaveReason" label="Lý do báo nghỉ *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showLeaveModal = false">Hủy</VaButton>
          <VaButton color="warning" type="submit" :loading="saving">Xác nhận báo nghỉ</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Xếp dạy bù -->
    <VaModal v-model="showMakeupModal" title="Xếp lịch dạy bù" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitMakeup">
        <p class="text-xs text-[var(--va-secondary)]">
          Cập nhật trực tiếp lịch mới trên bản ghi buổi {{ activeSession?.BuoiThu }} (ngày cũ: {{ formatDate(activeSession?.NgayHoc) }}).
        </p>
        <VaInput v-model="makeupForm.NgayHoc" type="date" label="Ngày dạy bù *" required />
        <div class="grid grid-cols-2 gap-2">
          <VaInput v-model="makeupForm.GioBatDau" type="time" label="Giờ bắt đầu *" required />
          <VaInput v-model="makeupForm.GioKetThuc" type="time" label="Giờ kết thúc *" required />
        </div>
        <VaSelect v-model="makeupForm.MaPhong" :options="roomOptions" value-by="value" text-by="text" label="Phòng dạy bù *" />
        <VaInput v-model="makeupForm.GhiChu" label="Ghi chú" placeholder="VD: Dạy bù do nghỉ lễ..." />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showMakeupModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu lịch dạy bù</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Phân công dạy thay -->
    <VaModal v-model="showSubModal" title="Phân công giảng viên dạy thay" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitSubstitute">
        <VaSelect
          v-model="subForm.MaGiangVienDay"
          :options="instructorOptions"
          value-by="value"
          text-by="text"
          label="Giảng viên dạy thay *"
        />
        <VaInput v-model="subForm.GhiChu" label="Ghi chú" placeholder="Lý do dạy thay..." />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showSubModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Phân công</VaButton>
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

const classes = ref<any[]>([])
const courses = ref<any[]>([])
const rooms = ref<any[]>([])
const instructors = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const statusFilter = ref('')

const showCreateModal = ref(false)
const conflictError = ref('')
const classForm = ref({
  MaKhoaHoc: '',
  MaPhong: '',
  MaGiangVien: '',
  TenLop: '',
  ThuTrongTuan: [2, 4, 6] as number[],
  GioBatDau: '18:00',
  GioKetThuc: '19:30',
  SiSoToiDa: 18,
  NgayBatDau: new Date().toISOString().slice(0, 10),
})

const showEditModal = ref(false)
const editForm = ref({ MaLop: '', TenLop: '', SiSoToiDa: 18, TrangThai: 'SAP_MO' })

const showDeleteModal = ref(false)
const deletingClass = ref<any>(null)
const deleteReason = ref('')

const showScheduleModal = ref(false)
const loadingSchedules = ref(false)
const activeClass = ref<any>(null)
const schedules = ref<any[]>([])

const activeSession = ref<any>(null)
const showLeaveModal = ref(false)
const leaveReason = ref('')
const showMakeupModal = ref(false)
const makeupForm = ref({ NgayHoc: '', GioBatDau: '18:00', GioKetThuc: '19:30', MaPhong: '', GhiChu: '' })
const showSubModal = ref(false)
const subForm = ref({ MaGiangVienDay: '', GhiChu: '' })

const weekdayOptions = [
  { value: 2, label: 'Thứ 2' },
  { value: 3, label: 'Thứ 3' },
  { value: 4, label: 'Thứ 4' },
  { value: 5, label: 'Thứ 5' },
  { value: 6, label: 'Thứ 6' },
  { value: 7, label: 'Thứ 7' },
  { value: 8, label: 'Chủ nhật' },
]

const columns = [
  { key: 'TenLop', label: 'Lớp học / Khóa' },
  { key: 'TenPhong', label: 'Phòng' },
  { key: 'TenGiangVien', label: 'Giảng viên' },
  { key: 'ThoiGian', label: 'Lịch học' },
  { key: 'SiSo', label: 'Sĩ số' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const scheduleColumns = [
  { key: 'BuoiThu', label: 'Buổi' },
  { key: 'NgayHoc', label: 'Ngày học' },
  { key: 'Gio', label: 'Khung giờ' },
  { key: 'TenPhong', label: 'Phòng' },
  { key: 'TenGiangVienDay', label: 'Giảng viên' },
  { key: 'LoaiBuoi', label: 'Trạng thái' },
  { key: 'GhiChu', label: 'Ghi chú' },
  { key: 'actions', label: 'Điều chỉnh' },
]

const courseOptions = computed(() =>
  courses.value
    .filter((c) => c.TrangThai === 'DANG_MO')
    .map((c) => ({ value: c.MaKhoaHoc, text: `${c.TenKhoaHoc} (${c.TongSoBuoi} buổi)` })),
)
const roomOptions = computed(() =>
  rooms.value
    .filter((r) => r.TrangThai === 'SAN_SANG')
    .map((r) => ({ value: r.MaPhong, text: `${r.TenPhong} (Tối đa ${r.SucChua})` })),
)
const instructorOptions = computed(() =>
  instructors.value.map((g) => ({ value: g.MaNhanSu, text: `${g.HoTen} (${g.ChuyenMon || 'GV'})` })),
)

const statusLabel = (s: string) => (s === 'SAP_MO' ? 'Sắp mở' : s === 'DANG_HOC' ? 'Đang học' : 'Đã kết thúc')
const statusColor = (s: string) => (s === 'SAP_MO' ? 'info' : s === 'DANG_HOC' ? 'success' : 'secondary')

const sessionTypeLabel = (t: string) => {
  if (t === 'BAO_NGHI') return 'Báo nghỉ'
  if (t === 'DAY_BU') return 'Dạy bù'
  if (t === 'DAY_THAY') return 'Dạy thay'
  return 'Bình thường'
}
const sessionTypeColor = (t: string) => {
  if (t === 'BAO_NGHI') return 'danger'
  if (t === 'DAY_BU') return 'info'
  if (t === 'DAY_THAY') return 'warning'
  return 'success'
}

const toggleWeekday = (day: number, checked: boolean) => {
  if (checked && !classForm.value.ThuTrongTuan.includes(day)) {
    classForm.value.ThuTrongTuan.push(day)
  } else if (!checked) {
    classForm.value.ThuTrongTuan = classForm.value.ThuTrongTuan.filter((d) => d !== day)
  }
}

const fetchMeta = async () => {
  const [cRes, rRes, iRes] = await Promise.all([
    api.get('/training/courses'),
    api.get('/training/rooms'),
    api.get('/training/instructors'),
  ])
  courses.value = cRes.data || []
  rooms.value = rRes.data || []
  instructors.value = iRes.data || []
}

const fetchClasses = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/classes', {
      params: { search: search.value, trangThai: statusFilter.value },
    })
    classes.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreateClass = () => {
  conflictError.value = ''
  classForm.value = {
    MaKhoaHoc: courseOptions.value[0]?.value || '',
    MaPhong: roomOptions.value[0]?.value || '',
    MaGiangVien: instructorOptions.value[0]?.value || '',
    TenLop: '',
    ThuTrongTuan: [2, 4, 6],
    GioBatDau: '18:00',
    GioKetThuc: '19:30',
    SiSoToiDa: 18,
    NgayBatDau: new Date().toISOString().slice(0, 10),
  }
  showCreateModal.value = true
}

const submitCreateClass = async () => {
  conflictError.value = ''
  saving.value = true
  try {
    const res = await api.post('/training/classes', classForm.value)
    notify({ message: res.message, color: 'success' })
    showCreateModal.value = false
    await fetchClasses()
  } catch (err: any) {
    const msg = extractErrorMessage(err)
    conflictError.value = msg
    notify({ message: msg, color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openEditClass = (row: any) => {
  editForm.value = { MaLop: row.MaLop, TenLop: row.TenLop, SiSoToiDa: row.SiSoToiDa, TrangThai: row.TrangThai }
  showEditModal.value = true
}

const submitEditClass = async () => {
  saving.value = true
  try {
    const res = await api.put(`/training/classes/${editForm.value.MaLop}`, editForm.value)
    notify({ message: res.message, color: 'success' })
    showEditModal.value = false
    await fetchClasses()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openDeleteClass = (row: any) => {
  deletingClass.value = row
  deleteReason.value = ''
  showDeleteModal.value = true
}

const confirmDeleteClass = async () => {
  if (!deleteReason.value.trim()) return notify({ message: 'Vui lòng nhập lý do', color: 'warning' })
  saving.value = true
  try {
    const res = await api.delete(`/training/classes/${deletingClass.value.MaLop}`, {
      data: { LyDo: deleteReason.value.trim() },
    })
    notify({ message: res.message, color: 'success' })
    showDeleteModal.value = false
    await fetchClasses()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openSchedules = async (cls: any) => {
  activeClass.value = cls
  showScheduleModal.value = true
  await reloadSchedules()
}

const reloadSchedules = async () => {
  if (!activeClass.value) return
  loadingSchedules.value = true
  try {
    const res = await api.get(`/training/classes/${activeClass.value.MaLop}/schedules`)
    schedules.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingSchedules.value = false
  }
}

const openLeave = (s: any) => {
  activeSession.value = s
  leaveReason.value = ''
  showLeaveModal.value = true
}

const submitLeave = async () => {
  saving.value = true
  try {
    const res = await api.put(`/training/schedules/${activeSession.value.MaLichHoc}/leave`, {
      GhiChu: leaveReason.value,
    })
    notify({ message: res.message, color: 'success' })
    showLeaveModal.value = false
    await reloadSchedules()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openMakeup = (s: any) => {
  activeSession.value = s
  makeupForm.value = {
    NgayHoc: String(s.NgayHoc).slice(0, 10),
    GioBatDau: s.GioBatDau,
    GioKetThuc: s.GioKetThuc,
    MaPhong: s.MaPhong,
    GhiChu: '',
  }
  showMakeupModal.value = true
}

const submitMakeup = async () => {
  saving.value = true
  try {
    const res = await api.put(`/training/schedules/${activeSession.value.MaLichHoc}/makeup`, makeupForm.value)
    notify({ message: res.message, color: 'success' })
    showMakeupModal.value = false
    await Promise.all([reloadSchedules(), fetchClasses()])
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openSubstitute = (s: any) => {
  activeSession.value = s
  subForm.value = { MaGiangVienDay: s.MaGiangVienDay, GhiChu: '' }
  showSubModal.value = true
}

const submitSubstitute = async () => {
  saving.value = true
  try {
    const res = await api.put(`/training/schedules/${activeSession.value.MaLichHoc}/substitute`, subForm.value)
    notify({ message: res.message, color: 'success' })
    showSubModal.value = false
    await reloadSchedules()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([search, statusFilter], fetchClasses)
onMounted(() => {
  fetchMeta()
  fetchClasses()
})
</script>
