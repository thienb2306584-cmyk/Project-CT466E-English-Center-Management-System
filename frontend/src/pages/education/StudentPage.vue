<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ HỌC VIÊN & ĐẦU VÀO</span>
      <VaButton icon="person_add" @click="openCreateModal">Tiếp nhận học viên</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="mb-4" style="max-width: 340px">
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

        <template #cell(hoc_phi_status)="{ rowData }">
          <VaBadge
            :text="rowData.da_dong_hoc_phi ? 'Đã đóng HP' : 'Chờ đóng HP'"
            :color="rowData.da_dong_hoc_phi ? 'success' : 'warning'"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton
            preset="plain"
            icon="school"
            color="primary"
            title="Kiểm tra đầu vào & Đăng ký lộ trình"
            class="mr-2"
            @click="openEnrollModal(rowData)"
          />
          <VaButton preset="plain" icon="edit" title="Sửa hồ sơ" class="mr-2" @click="openEditModal(rowData)" />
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


  <VaModal
    v-model="showModal"
    :title="isEdit ? 'Cập nhật hồ sơ học viên' : 'Tiếp nhận hồ sơ học viên mới'"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput v-model="form.ho_ten" label="Họ và tên học viên *" placeholder="VD: Nguyễn Văn An" />
        <VaInput v-model="form.ngay_sinh" type="date" label="Ngày sinh" />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput v-model="form.so_dien_thoai" label="Số điện thoại" placeholder="090xxxxxxx" />
        <VaInput v-model="form.email" type="email" label="Email" placeholder="hocvien@gmail.com" />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput v-model="form.nguoi_giam_ho" label="Người giám hộ (nếu có)" placeholder="Họ tên phụ huynh" />
        <VaInput v-model="form.sdt_giam_ho" label="SĐT người giám hộ" placeholder="091xxxxxxx" />
      </div>

      <div v-if="!isEdit" class="p-3 rounded bg-gray-100 text-xs text-secondary">
        Lưu ý: Tài khoản đăng nhập của học viên sẽ được hệ thống tự động cấp sau khi đăng ký lộ trình và hoàn tất đóng học phí.
      </div>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Lưu hồ sơ</VaButton>
    </template>
  </VaModal>


  <VaModal v-model="showEnrollModal" title="Tư vấn đầu vào & Đăng ký lộ trình" hide-default-actions size="medium">
    <div class="flex flex-col gap-4 my-2">
      <div>
        Học viên: <strong>{{ selectedStudent?.ho_ten }}</strong> ({{ selectedStudent?.ma_hoc_vien }})
      </div>


      <VaSelect
        v-model="enrollForm.lo_trinh_id"
        label="1. Chọn chứng chỉ / Lộ trình mục tiêu *"
        :options="roadmaps"
        text-by="ten_lo_trinh"
        value-by="id"
        placeholder="Chọn lộ trình (IELTS, TOEIC, Giao tiếp...)"
        @update:modelValue="onRoadmapChange"
      />


      <div class="p-3 border rounded">
        <div class="font-semibold text-xs text-primary mb-2">
          2. KẾT QUẢ THI THỬ ĐẦU VÀO (NHẬP ĐỂ HỆ THỐNG ĐỀ XUẤT KHÓA HỌC)
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <VaInput
            v-model.number="enrollForm.diem_nghe"
            type="number"
            step="0.5"
            min="0"
            label="Nghe"
            @update:modelValue="onScoreChange"
          />
          <VaInput
            v-model.number="enrollForm.diem_noi"
            type="number"
            step="0.5"
            min="0"
            label="Nói"
            @update:modelValue="onScoreChange"
          />
          <VaInput
            v-model.number="enrollForm.diem_doc"
            type="number"
            step="0.5"
            min="0"
            label="Đọc"
            @update:modelValue="onScoreChange"
          />
          <VaInput
            v-model.number="enrollForm.diem_viet"
            type="number"
            step="0.5"
            min="0"
            label="Viết"
            @update:modelValue="onScoreChange"
          />
        </div>

        <div v-if="calculatedEntryScore !== null" class="mt-3 p-2 rounded bg-blue-50 text-sm">
          <div>
            Điểm quy đổi ({{ isToeicScale ? 'Tổng điểm TOEIC' : 'Trung bình kỹ năng' }}):
            <strong>{{ calculatedEntryScore }}</strong>
          </div>
          <div v-if="suggestedCourse" class="mt-1 text-success">
            Đề xuất khóa bắt đầu: <strong>{{ suggestedCourse.ten_khoa_hoc }}</strong>
          </div>
          <div v-else class="mt-1 text-warning">
            Chưa tìm thấy khóa khớp khung điểm này trong lộ trình đã chọn, vui lòng chọn thủ công bên dưới.
          </div>
        </div>
      </div>


      <VaSelect
        v-model="enrollForm.khoa_bat_dau_id"
        label="3. Khóa học bắt đầu *"
        :options="filteredCoursesByRoadmap"
        :text-by="(c: any) => `${c.ten_khoa_hoc} (${Number(c.hoc_phi_mac_dinh).toLocaleString('vi-VN')}đ)`"
        value-by="id"
        placeholder="Chọn khóa học bắt đầu"
        no-options-text="Lộ trình này chưa có khóa học"
        @update:modelValue="recalcTuition"
      />

      <VaInput
        v-model.number="enrollForm.tong_hoc_phi"
        type="number"
        label="Tổng học phí trọn gói lộ trình (VNĐ) *"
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
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

// Đổi prefix này nếu route tuyển sinh của bạn mount ở đường dẫn khác (VD: '/tuyen-sinh' hoặc '/enrollments')
const ENROLLMENT_API = '/enrollments'

const students = ref<any[]>([])
const roadmaps = ref<any[]>([])
const courses = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')

const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<string | null>(null)

const showEnrollModal = ref(false)
const selectedStudent = ref<any>(null)

const form = reactive({
  ho_ten: '',
  ngay_sinh: '',
  so_dien_thoai: '',
  email: '',
  nguoi_giam_ho: '',
  sdt_giam_ho: '',
})

const enrollForm = reactive({
  lo_trinh_id: null as string | null,
  khoa_bat_dau_id: null as string | null,
  tong_hoc_phi: 0,
  ly_do_chon_khac: '',
  diem_nghe: null as number | null,
  diem_noi: null as number | null,
  diem_doc: null as number | null,
  diem_viet: null as number | null,
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_hoc_vien', label: 'Mã HV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'ngay_sinh', label: 'Ngày sinh' },
  { key: 'so_dien_thoai', label: 'Số điện thoại' },
  { key: 'hoc_phi_status', label: 'Trạng thái HP' },
  { key: 'actions', label: 'Thao tác', width: '140px' },
]

const filteredStudents = computed(() => {
  if (!search.value.trim()) return students.value
  const q = search.value.toLowerCase().trim()
  return students.value.filter(
    (s) =>
      s.ho_ten?.toLowerCase().includes(q) ||
      s.ma_hoc_vien?.toLowerCase().includes(q) ||
      s.so_dien_thoai?.includes(q),
  )
})

// Lọc danh sách khóa học theo Lộ trình đã chọn trên Dropdown 1
const filteredCoursesByRoadmap = computed(() => {
  if (!enrollForm.lo_trinh_id) return courses.value
  return courses.value
    .filter((c) => c.lo_trinh_id === enrollForm.lo_trinh_id)
    .sort((a, b) => Number(a.thu_tu) - Number(b.thu_tu))
})

// Nhận diện thang điểm TOEIC (tổng điểm) hay IELTS/thang 10 (trung bình cộng)
const isToeicScale = computed(() => {
  const selectedRm = roadmaps.value.find((r) => r.id === enrollForm.lo_trinh_id)
  if (selectedRm && /toeic/i.test(selectedRm.ten_lo_trinh)) return true
  const raw = [enrollForm.diem_nghe, enrollForm.diem_noi, enrollForm.diem_doc, enrollForm.diem_viet]
  return raw.some((v) => v !== null && v !== undefined && String(v) !== '' && Number(v) > 10)
})

// Quy đổi điểm đầu vào
const calculatedEntryScore = computed(() => {
  const scores = [enrollForm.diem_nghe, enrollForm.diem_noi, enrollForm.diem_doc, enrollForm.diem_viet]
    .filter((v) => v !== null && v !== undefined && String(v) !== '')
    .map(Number)
    .filter((n) => !Number.isNaN(n) && n >= 0)

  if (scores.length === 0) return null
  const sum = scores.reduce((a, b) => a + b, 0)
  if (isToeicScale.value) return sum
  return Math.round((sum / scores.length) * 2) / 2
})

// Gợi ý khóa học khớp khoảng điểm đầu vào trong lộ trình đã chọn
const suggestedCourse = computed(() => {
  if (calculatedEntryScore.value === null) return null
  return filteredCoursesByRoadmap.value.find((c) => {
    const tu = Number(c.diem_dau_vao_tu ?? 0)
    const den = c.diem_dau_vao_den !== null && c.diem_dau_vao_den !== '' ? Number(c.diem_dau_vao_den) : 9999
    return calculatedEntryScore.value! >= tu && calculatedEntryScore.value! <= den
  })
})

// Tính lại tổng học phí từ khóa bắt đầu đến hết lộ trình đó
const recalcTuition = () => {
  const startCourse = courses.value.find((c) => c.id === enrollForm.khoa_bat_dau_id)
  if (!startCourse) {
    enrollForm.tong_hoc_phi = 0
    return
  }
  const remainingCourses = courses.value.filter(
    (c) => c.lo_trinh_id === startCourse.lo_trinh_id && Number(c.thu_tu) >= Number(startCourse.thu_tu),
  )
  enrollForm.tong_hoc_phi = remainingCourses.reduce((sum, c) => sum + Number(c.hoc_phi_mac_dinh || 0), 0)
}

// Khi đổi lộ trình -> chọn khóa phù hợp và tính lại học phí
const onRoadmapChange = () => {
  if (suggestedCourse.value) {
    enrollForm.khoa_bat_dau_id = suggestedCourse.value.id
  } else {
    enrollForm.khoa_bat_dau_id = filteredCoursesByRoadmap.value[0]?.id ?? null
  }
  recalcTuition()
}

// Khi nhập điểm -> nếu có khóa đề xuất thì tự chọn và tính lại học phí
const onScoreChange = () => {
  if (suggestedCourse.value) {
    enrollForm.khoa_bat_dau_id = suggestedCourse.value.id
    recalcTuition()
  }
}

const fetchStudents = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/students')
    students.value = res.data || res
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải danh sách học viên',
      color: 'danger',
    })
  } finally {
    loading.value = false
  }
}

const fetchRoadmapsAndCourses = async () => {
  try {
    const [resRm, resCr]: any[] = await Promise.all([api.get('/roadmaps'), api.get('/courses')])
    roadmaps.value = resRm.data || resRm
    courses.value = resCr.data || resCr
  } catch (err) {
    console.warn('Lỗi tải danh sách lộ trình / khóa học:', err)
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
        ho_ten: form.ho_ten.trim(),
        ngay_sinh: form.ngay_sinh || null,
        so_dien_thoai: form.so_dien_thoai?.trim() || null,
        email: form.email?.trim() || null,
        nguoi_giam_ho: form.nguoi_giam_ho?.trim() || null,
        sdt_giam_ho: form.sdt_giam_ho?.trim() || null,
      })
      notify({ message: 'Tiếp nhận hồ sơ học viên thành công', color: 'success' })
    }
    showModal.value = false
    await fetchStudents()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Thao tác thất bại',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

const openEnrollModal = (student: any) => {
  selectedStudent.value = student
  const defaultRoadmapId = roadmaps.value[0]?.id ?? null
  Object.assign(enrollForm, {
    lo_trinh_id: defaultRoadmapId,
    khoa_bat_dau_id: null,
    tong_hoc_phi: 0,
    ly_do_chon_khac: '',
    diem_nghe: null,
    diem_noi: null,
    diem_doc: null,
    diem_viet: null,
  })
  enrollForm.khoa_bat_dau_id = filteredCoursesByRoadmap.value[0]?.id ?? null
  recalcTuition()
  showEnrollModal.value = true
}

const handleEnrollSubmit = async () => {
  if (!selectedStudent.value || !enrollForm.khoa_bat_dau_id) {
    return notify({ message: 'Vui lòng chọn lộ trình và khóa học bắt đầu', color: 'warning' })
  }

  submitting.value = true
  try {
    await api.post(ENROLLMENT_API, {
      hoc_vien_id: selectedStudent.value.id,
      khoa_bat_dau_id: enrollForm.khoa_bat_dau_id,
      tong_hoc_phi: Number(enrollForm.tong_hoc_phi),
      ly_do_chon_khac: enrollForm.ly_do_chon_khac?.trim() || null,
      diem_nghe: enrollForm.diem_nghe,
      diem_noi: enrollForm.diem_noi,
      diem_doc: enrollForm.diem_doc,
      diem_viet: enrollForm.diem_viet,
    })
    notify({
      message: 'Đăng ký lộ trình thành công! Vui lòng thu học phí để cấp tài khoản và xếp lớp.',
      color: 'success',
    })
    showEnrollModal.value = false
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Đăng ký thất bại',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id: string) => {
  if (!confirm('Ngừng theo dõi hồ sơ học viên này?')) return
  try {
    await api.put(`/students/${id}`, { trang_thai: 'Ngừng hoạt động' })
    notify({ message: 'Đã cập nhật trạng thái học viên', color: 'success' })
    await fetchStudents()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Thao tác thất bại',
      color: 'danger',
    })
  }
}

onMounted(async () => {
  await fetchRoadmapsAndCourses()
  await fetchStudents()
})
</script>