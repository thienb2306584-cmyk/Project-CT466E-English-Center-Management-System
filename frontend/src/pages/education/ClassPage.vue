<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ LỚP HỌC</span>
      <VaButton icon="add" @click="openCreateModal">Thêm lớp học</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <!-- Thanh tìm kiếm & lọc trạng thái -->
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 300px;">
          <VaInput v-model="search" placeholder="Tìm theo tên lớp học..." clearable />
        </div>
        <div style="width: 240px;">
          <VaSelect
            v-model="statusFilter"
            :options="['Chờ mở lớp', 'Đang học', 'Đã kết thúc', 'Đã hủy']"
            placeholder="Lọc theo trạng thái"
            clearable
          />
        </div>
      </div>

      <!-- Bảng dữ liệu Lớp học -->
      <VaDataTable
        :items="filteredClasses"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu lớp học"
      >
        <template #cell(stt)="{ rowIndex }">
          {{ rowIndex + 1 }}
        </template>

        <template #cell(si_so)="{ rowData }">
          {{ rowData.si_so_toi_thieu }} - {{ rowData.si_so_toi_da }} HV
        </template>

        <template #cell(thoi_gian)="{ rowData }">
          {{ formatDate(rowData.ngay_bat_dau) }} → {{ formatDate(rowData.ngay_ket_thuc) }}
        </template>

        <template #cell(trang_thai)="{ rowData }">
          <VaBadge
            :text="rowData.trang_thai"
            :color="getStatusColor(rowData.trang_thai)"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton preset="plain" icon="edit" class="mr-2" @click="openEditModal(rowData)" />
          <VaButton preset="plain" icon="delete" color="danger" @click="handleDelete(rowData.id)" />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <!-- Modal Thêm / Sửa Lớp học -->
  <VaModal
    v-model="showModal"
    :title="isEdit ? 'Cập nhật thông tin lớp học' : 'Mở lớp học mới'"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <VaInput
        v-model="form.ten_lop"
        label="Tên lớp học *"
        placeholder="VD: IELTS-F01-T246"
        :rules="[(v: string) => !!v?.trim() || 'Vui lòng nhập tên lớp học']"
      />

      <VaSelect
        v-model="form.khoa_hoc_id"
        label="Thuộc khóa học *"
        :options="courses"
        text-by="ten_khoa_hoc"
        value-by="id"
        placeholder="Chọn khóa học"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaSelect
          v-model="form.phong_hoc_id"
          label="Phòng học"
          :options="rooms"
          text-by="ten_phong"
          value-by="id"
          placeholder="Chọn phòng học"
          clearable
        />
        <VaSelect
          v-model="form.giang_vien_id"
          label="Giảng viên phụ trách"
          :options="teachers"
          text-by="ho_ten"
          value-by="id"
          placeholder="Chọn giảng viên"
          clearable
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model.number="form.si_so_toi_thieu"
          type="number"
          label="Sĩ số tối thiểu *"
          :rules="[(v: number) => v >= 1 || 'Tối thiểu 1 học viên']"
        />
        <VaInput
          v-model.number="form.si_so_toi_da"
          type="number"
          label="Sĩ số tối đa *"
          :rules="[(v: number) => v >= form.si_so_toi_thieu || 'Phải >= sĩ số tối thiểu']"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.ngay_bat_dau"
          type="date"
          label="Ngày bắt đầu *"
        />
        <VaInput
          v-model="form.ngay_ket_thuc"
          type="date"
          label="Ngày kết thúc *"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.duong_dan_lop"
          label="Đường dẫn lớp (Zalo/Google Meet)"
          placeholder="https://..."
        />
        <VaSelect
          v-if="isEdit"
          v-model="form.trang_thai"
          label="Trạng thái lớp"
          :options="['Chờ mở lớp', 'Đang học', 'Đã kết thúc', 'Đã hủy']"
        />
      </div>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Lưu thông tin</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

const classes = ref<any[]>([])
const courses = ref<any[]>([])
const rooms = ref<any[]>([])
const teachers = ref<any[]>([])

const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const statusFilter = ref<string | null>(null)
const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  ten_lop: '',
  khoa_hoc_id: null as string | null,
  phong_hoc_id: null as string | null,
  giang_vien_id: null as string | null,
  si_so_toi_thieu: 5,
  si_so_toi_da: 20,
  ngay_bat_dau: '',
  ngay_ket_thuc: '',
  duong_dan_lop: '',
  trang_thai: 'Chờ mở lớp',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'id', label: 'Mã lớp', sortable: true },
  { key: 'ten_lop', label: 'Tên lớp', sortable: true },
  { key: 'ten_khoa_hoc', label: 'Khóa học', sortable: true },
  { key: 'ten_phong', label: 'Phòng học', sortable: true },
  { key: 'ten_giang_vien', label: 'Giảng viên', sortable: true },
  { key: 'si_so', label: 'Sĩ số' },
  { key: 'thoi_gian', label: 'Thời gian học' },
  { key: 'trang_thai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác', width: '110px' },
]

const filteredClasses = computed(() => {
  return classes.value.filter((c) => {
    const kw = search.value.trim().toLowerCase()
    const matchName =
      !kw ||
      c.ten_lop?.toLowerCase().includes(kw) ||
      c.id?.toLowerCase().includes(kw)
    const matchStatus = !statusFilter.value || c.trang_thai === statusFilter.value
    return matchName && matchStatus
  })
})

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('vi-VN')
}

const getStatusColor = (status: string) => {
  if (status === 'Đang học') return 'success'
  if (status === 'Chờ mở lớp') return 'info'
  if (status === 'Đã hủy') return 'danger'
  return 'secondary'
}

// Tải dữ liệu danh mục cho các dropdown
const fetchDropdownData = async () => {
  try {
    const [resCourses, resRooms, resTeachers]: any = await Promise.all([
      api.get('/courses'),
      api.get('/rooms'),
      api.get('/employees', { params: { vai_tro_id: 'VT04', trang_thai: 'Đang làm việc' } }),
    ])
    courses.value = resCourses.data || resCourses
    rooms.value = resRooms.data || resRooms
    teachers.value = resTeachers.data || resTeachers
  } catch (err) {
    console.warn('Một số danh mục dropdown chưa tải được:', err)
  }
}

const fetchClasses = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/classes')
    classes.value = res.data || res
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải danh sách lớp học', color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  isEdit.value = false
  editingId.value = null
  form.ten_lop = ''
  form.khoa_hoc_id = courses.value[0]?.id ?? null
  form.phong_hoc_id = null
  form.giang_vien_id = null
  form.si_so_toi_thieu = 5
  form.si_so_toi_da = 20
  form.ngay_bat_dau = ''
  form.ngay_ket_thuc = ''
  form.duong_dan_lop = ''
  form.trang_thai = 'Chờ mở lớp'
  showModal.value = true
}

const openEditModal = (row: any) => {
  isEdit.value = true
  editingId.value = row.id
  form.ten_lop = row.ten_lop
  form.khoa_hoc_id = row.khoa_hoc_id
  form.phong_hoc_id = row.phong_hoc_id
  form.giang_vien_id = row.giang_vien_id
  form.si_so_toi_thieu = row.si_so_toi_thieu
  form.si_so_toi_da = row.si_so_toi_da
  form.ngay_bat_dau = row.ngay_bat_dau ? String(row.ngay_bat_dau).slice(0, 10) : ''
  form.ngay_ket_thuc = row.ngay_ket_thuc ? String(row.ngay_ket_thuc).slice(0, 10) : ''
  form.duong_dan_lop = row.duong_dan_lop || ''
  form.trang_thai = row.trang_thai
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.ten_lop.trim() || !form.khoa_hoc_id || !form.ngay_bat_dau || !form.ngay_ket_thuc) {
    return notify({ message: 'Vui lòng nhập đầy đủ các trường bắt buộc (*)', color: 'warning' })
  }
  if (form.si_so_toi_da < form.si_so_toi_thieu) {
    return notify({ message: 'Sĩ số tối đa phải lớn hơn hoặc bằng sĩ số tối thiểu', color: 'warning' })
  }
  if (form.ngay_ket_thuc < form.ngay_bat_dau) {
    return notify({ message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu', color: 'warning' })
  }

  const payload = {
    ten_lop: form.ten_lop.trim(),
    khoa_hoc_id: form.khoa_hoc_id,
    phong_hoc_id: form.phong_hoc_id || null,
    giang_vien_id: form.giang_vien_id || null,
    si_so_toi_thieu: Number(form.si_so_toi_thieu),
    si_so_toi_da: Number(form.si_so_toi_da),
    ngay_bat_dau: form.ngay_bat_dau,
    ngay_ket_thuc: form.ngay_ket_thuc,
    duong_dan_lop: form.duong_dan_lop?.trim() || null,
    trang_thai: form.trang_thai,
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/classes/${editingId.value}`, payload)
      notify({ message: 'Cập nhật lớp học thành công', color: 'success' })
    } else {
      await api.post('/classes', payload)
      notify({ message: 'Mở lớp học mới thành công', color: 'success' })
    }
    showModal.value = false
    fetchClasses()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || err.response?.data?.message || 'Thao tác thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

// Xóa mềm (Hủy lớp)
const handleDelete = async (id: string) => {
  if (!confirm('Bạn có chắc chắn muốn hủy lớp học này?')) return
  try {
    await api.put(`/classes/${id}`, { trang_thai: 'Đã hủy' })
    notify({ message: 'Đã hủy lớp học', color: 'success' })
    fetchClasses()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || err.response?.data?.message || 'Không thể hủy lớp học', color: 'danger' })
  }
}

onMounted(async () => {
  await fetchDropdownData()
  await fetchClasses()
})
</script>