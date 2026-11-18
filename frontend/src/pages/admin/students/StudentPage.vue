<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ HỌC VIÊN & ĐẦU VÀO</span>
      <VaButton icon="person_add" @click="openCreateModal">Tiếp nhận học viên</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="mb-4" style="max-width: 340px;">
        <VaInput v-model="search" placeholder="Tìm theo mã HV, họ tên hoặc SĐT..." clearable />
      </div>

      <VaDataTable
        :items="filteredStudents"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu học viên"
      >
        <template #cell(stt)="{ rowIndex }">
          {{ rowIndex + 1 }}
        </template>

        <template #cell(ngay_sinh)="{ rowData }">
          {{ rowData.ngay_sinh ? new Date(rowData.ngay_sinh).toLocaleDateString('vi-VN') : '—' }}
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton
            preset="plain"
            icon="school"
            color="primary"
            title="Đăng ký lộ trình"
            class="mr-2"
            @click="openEnrollModal(rowData)"
          />
          <VaButton
            preset="plain"
            icon="edit"
            title="Sửa hồ sơ"
            class="mr-2"
            @click="openEditModal(rowData)"
          />
          <VaButton
            preset="plain"
            icon="delete"
            color="danger"
            title="Ngừng theo dõi"
            @click="handleDelete(rowData.id)"
          />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <!-- Modal Thêm / Sửa Học viên & Điểm đầu vào -->
  <VaModal
    v-model="showModal"
    :title="isEdit ? 'Cập nhật hồ sơ học viên' : 'Tiếp nhận học viên mới'"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.ho_ten"
          label="Họ và tên học viên *"
          placeholder="VD: Nguyễn Văn An"
        />
        <VaInput
          v-model="form.ngay_sinh"
          type="date"
          label="Ngày sinh"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.so_dien_thoai"
          label="Số điện thoại"
          placeholder="090xxxxxxx"
        />
        <VaInput
          v-model="form.email"
          type="email"
          label="Email"
          placeholder="hocvien@gmail.com"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.nguoi_giam_ho"
          label="Người giám hộ (nếu có)"
          placeholder="Họ tên phụ huynh"
        />
        <VaInput
          v-model="form.sdt_giam_ho"
          label="SĐT người giám hộ"
          placeholder="091xxxxxxx"
        />
      </div>

      <!-- Phần nhập kết quả kiểm tra đầu vào (Chỉ hiện khi tiếp nhận mới) -->
      <template v-if="!isEdit">
        <VaDivider />
        <span class="font-semibold text-sm text-primary">KẾT QUẢ KIỂM TRA ĐẦU VÀO (TÙY CHỌN)</span>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <VaInput v-model.number="form.diem_nghe" type="number" step="0.5" label="Nghe" />
          <VaInput v-model.number="form.diem_noi" type="number" step="0.5" label="Nói" />
          <VaInput v-model.number="form.diem_doc" type="number" step="0.5" label="Đọc" />
          <VaInput v-model.number="form.diem_viet" type="number" step="0.5" label="Viết" />
        </div>
        <div v-if="suggestedCourse" class="p-3 rounded bg-blue-50 text-sm">
          Điểm trung bình đầu vào: <strong>{{ avgEntranceScore }}</strong> $\rightarrow$
          Gợi ý khóa bắt đầu: <strong>{{ suggestedCourse.ten_khoa_hoc }}</strong>
          ({{ suggestedCourse.ten_lo_trinh }})
        </div>
      </template>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Lưu thông tin</VaButton>
    </template>
  </VaModal>

  <!-- Modal Đăng ký lộ trình cho học viên -->
  <VaModal
    v-model="showEnrollModal"
    title="Đăng ký lộ trình học"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <div>Học viên: <strong>{{ selectedStudent?.ho_ten }}</strong> ({{ selectedStudent?.ma_hoc_vien }})</div>

      <VaSelect
        v-model="enrollForm.khoa_bat_dau_id"
        label="Chọn khóa học bắt đầu *"
        :options="courses"
        text-by="ten_khoa_hoc"
        value-by="id"
        placeholder="Chọn khóa học"
      />

      <VaInput
        v-model.number="enrollForm.tong_hoc_phi"
        type="number"
        label="Tổng học phí lộ trình (VNĐ) *"
      />

      <VaInput
        v-model="enrollForm.ly_do_chon_khac"
        label="Ghi chú / Lý do chọn khác gợi ý (nếu có)"
        placeholder="VD: Học viên xin học lại từ khóa nền tảng"
      />
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showEnrollModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleEnrollSubmit">Xác nhận đăng ký</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../../services/api'

const { init: notify } = useToast()
const students = ref<any[]>([])
const courses = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')

const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const showEnrollModal = ref(false)
const selectedStudent = ref<any>(null)

const form = reactive({
  ho_ten: '',
  ngay_sinh: '',
  so_dien_thoai: '',
  email: '',
  nguoi_giam_ho: '',
  sdt_giam_ho: '',
  diem_nghe: null as number | null,
  diem_noi: null as number | null,
  diem_doc: null as number | null,
  diem_viet: null as number | null,
})

const enrollForm = reactive({
  khoa_bat_dau_id: null as number | null,
  tong_hoc_phi: 0,
  ly_do_chon_khac: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_hoc_vien', label: 'Mã HV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'ngay_sinh', label: 'Ngày sinh' },
  { key: 'so_dien_thoai', label: 'Số điện thoại' },
  { key: 'email', label: 'Email' },
  { key: 'actions', label: 'Thao tác', width: '140px' },
]

const filteredStudents = computed(() => {
  if (!search.value.trim()) return students.value
  const q = search.value.toLowerCase()
  return students.value.filter(
    (s) =>
      s.ho_ten?.toLowerCase().includes(q) ||
      s.ma_hoc_vien?.toLowerCase().includes(q) ||
      s.so_dien_thoai?.includes(q)
  )
})

// Tính điểm trung bình 4 kỹ năng đầu vào
const avgEntranceScore = computed(() => {
  const scores = [form.diem_nghe, form.diem_noi, form.diem_doc, form.diem_viet].filter(
    (v) => v !== null && v !== undefined && String(v) !== ''
  ) as number[]
  if (scores.length === 0) return null
  const sum = scores.reduce((a, b) => a + Number(b), 0)
  return Number((sum / scores.length).toFixed(2))
})

// Gợi ý khóa học khớp khoảng điểm đầu vào
const suggestedCourse = computed(() => {
  if (avgEntranceScore.value === null) return null
  return courses.value.find((c) => {
    const tu = Number(c.diem_dau_vao_tu ?? 0)
    const den = c.diem_dau_vao_den !== null ? Number(c.diem_dau_vao_den) : 999
    return avgEntranceScore.value! >= tu && avgEntranceScore.value! <= den
  })
})

// Tự động tính tổng học phí từ khóa bắt đầu đến hết lộ trình đó
watch(
  () => enrollForm.khoa_bat_dau_id,
  (newCourseId) => {
    const startCourse = courses.value.find((c) => c.id === newCourseId)
    if (!startCourse) return
    const remainingCourses = courses.value.filter(
      (c) => c.lo_trinh_id === startCourse.lo_trinh_id && c.thu_tu >= startCourse.thu_tu
    )
    enrollForm.tong_hoc_phi = remainingCourses.reduce(
      (sum, c) => sum + Number(c.hoc_phi_mac_dinh || 0),
      0
    )
  }
)

const fetchStudents = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/students')
    students.value = res.data || res
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi tải danh sách học viên', color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchCourses = async () => {
  try {
    const res: any = await api.get('/courses')
    courses.value = res.data || res
  } catch (err) {
    console.warn('Lỗi tải danh sách khóa học:', err)
  }
}

const openCreateModal = () => {
  isEdit.value = false
  editingId.value = null
  Object.assign(form, {
    ho_ten: '',
    ngay_sinh: '',
    so_dien_thoai: '',
    email: '',
    nguoi_giam_ho: '',
    sdt_giam_ho: '',
    diem_nghe: null,
    diem_noi: null,
    diem_doc: null,
    diem_viet: null,
  })
  showModal.value = true
}

const openEditModal = (row: any) => {
  isEdit.value = true
  editingId.value = row.id
  Object.assign(form, {
    ho_ten: row.ho_ten,
    ngay_sinh: row.ngay_sinh ? String(row.ngay_sinh).slice(0, 10) : '',
    so_dien_thoai: row.so_dien_thoai || '',
    email: row.email || '',
    nguoi_giam_ho: row.nguoi_giam_ho || '',
    sdt_giam_ho: row.sdt_giam_ho || '',
  })
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.ho_ten.trim()) {
    return notify({ message: 'Vui lòng nhập họ tên học viên', color: 'warning' })
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/students/${editingId.value}`, {
        ho_ten: form.ho_ten.trim(),
        ngay_sinh: form.ngay_sinh || null,
        so_dien_thoai: form.so_dien_thoai?.trim() || null,
        email: form.email?.trim() || null,
        nguoi_giam_ho: form.nguoi_giam_ho?.trim() || null,
        sdt_giam_ho: form.sdt_giam_ho?.trim() || null,
      })
      notify({ message: 'Cập nhật hồ sơ thành công', color: 'success' })
    } else {
      await api.post('/students', {
        ...form,
        ho_ten: form.ho_ten.trim(),
        ngay_sinh: form.ngay_sinh || null,
        so_dien_thoai: form.so_dien_thoai?.trim() || null,
        email: form.email?.trim() || null,
      })
      notify({ message: 'Tiếp nhận học viên thành công', color: 'success' })
    }
    showModal.value = false
    fetchStudents()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Thao tác thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const openEnrollModal = (student: any) => {
  selectedStudent.value = student
  enrollForm.khoa_bat_dau_id = courses.value[0]?.id ?? null
  enrollForm.ly_do_chon_khac = ''
  showEnrollModal.value = true
}

const handleEnrollSubmit = async () => {
  if (!selectedStudent.value || !enrollForm.khoa_bat_dau_id) {
    return notify({ message: 'Vui lòng chọn khóa học bắt đầu', color: 'warning' })
  }

  submitting.value = true
  try {
    await api.post('/enrollments/roadmaps', {
      hoc_vien_id: selectedStudent.value.id,
      khoa_bat_dau_id: Number(enrollForm.khoa_bat_dau_id),
      tong_hoc_phi: Number(enrollForm.tong_hoc_phi),
      ly_do_chon_khac: enrollForm.ly_do_chon_khac?.trim() || null,
    })
    notify({ message: 'Đăng ký lộ trình cho học viên thành công', color: 'success' })
    showEnrollModal.value = false
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Đăng ký thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id: number) => {
  if (!confirm('Ngừng theo dõi hồ sơ học viên này?')) return
  try {
    await api.put(`/students/${id}`, { trang_thai: 'Ngừng hoạt động' })
    notify({ message: 'Đã cập nhật trạng thái học viên', color: 'success' })
    fetchStudents()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Thao tác thất bại', color: 'danger' })
  }
}

onMounted(async () => {
  await fetchCourses()
  await fetchStudents()
})
</script>