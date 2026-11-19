<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ KHÓA HỌC</span>
      <VaButton icon="add" @click="openCreateModal">Thêm khóa học</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <!-- Bộ lọc tìm kiếm & Lọc theo lộ trình -->
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 280px;">
          <VaInput v-model="search" placeholder="Tìm theo tên khóa học..." clearable />
        </div>
        <div style="width: 280px;">
          <VaSelect
            v-model="selectedRoadmapFilter"
            :options="roadmaps"
            text-by="ten_lo_trinh"
            value-by="id"
            placeholder="Lọc theo lộ trình"
            clearable
          />
        </div>
      </div>

      <!-- Bảng dữ liệu khóa học -->
      <VaDataTable
        :items="filteredCourses"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu khóa học"
      >
        <template #cell(hoc_phi_mac_dinh)="{ rowData }">
          {{ Number(rowData.hoc_phi_mac_dinh).toLocaleString('vi-VN') }} VNĐ
        </template>

        <template #cell(diem_dau_vao)="{ rowData }">
          {{ rowData.diem_dau_vao_tu ?? 0 }} - {{ rowData.diem_dau_vao_den ?? 'Tối đa' }}
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton preset="plain" icon="edit" class="mr-2" @click="openEditModal(rowData)" />
          <VaButton preset="plain" icon="delete" color="danger" @click="handleDelete(rowData.id)" />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <!-- Modal Thêm / Sửa Khóa học -->
  <VaModal
    v-model="showModal"
    :title="isEdit ? 'Cập nhật khóa học' : 'Thêm khóa học mới'"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <VaSelect
        v-model="form.lo_trinh_id"
        label="Thuộc lộ trình *"
        :options="roadmaps"
        text-by="ten_lo_trinh"
        value-by="id"
        placeholder="Chọn lộ trình đào tạo"
        no-options-text="Chưa có lộ trình hoạt động"
      />

      <VaInput
        v-model="form.ten_khoa_hoc"
        label="Tên khóa học *"
        placeholder="VD: IELTS Foundation 4.5"
        :rules="[(v: string) => !!v?.trim() || 'Vui lòng nhập tên khóa học']"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model.number="form.thu_tu"
          type="number"
          label="Thứ tự trong lộ trình *"
          placeholder="VD: 1"
          :rules="[(v: number) => v >= 1 || 'Thứ tự từ 1 trở lên']"
        />
        <VaInput
          v-model.number="form.so_buoi"
          type="number"
          label="Tổng số buổi *"
          placeholder="VD: 24"
          :rules="[(v: number) => v > 0 || 'Số buổi phải lớn hơn 0']"
        />
        <VaInput
          v-model.number="form.so_buoi_tuan"
          type="number"
          label="Số buổi học trong tuần *"
          placeholder="VD: 3"
          :rules="[(v: number) => (v >= 1 && v <= 7) || 'Từ 1 đến 7 buổi/tuần']"
        />
        <VaInput
          v-model.number="form.hoc_phi_mac_dinh"
          type="number"
          label="Học phí mặc định (VNĐ) *"
          placeholder="VD: 3500000"
          :rules="[(v: number) => v >= 0 || 'Học phí không hợp lệ']"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model="form.diem_dau_vao_tu"
          type="number"
          step="0.5"
          label="Điểm đầu vào từ"
          placeholder="VD: 0"
        />
        <VaInput
          v-model="form.diem_dau_vao_den"
          type="number"
          step="0.5"
          label="Điểm đầu vào đến (bỏ trống nếu không giới hạn)"
          placeholder="VD: 4.5"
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
const courses = ref<any[]>([])
const roadmaps = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const selectedRoadmapFilter = ref<string | null>(null)
const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  lo_trinh_id: null as string | null,
  ten_khoa_hoc: '',
  thu_tu: 1,
  so_buoi: 24,
  so_buoi_tuan: 3,
  hoc_phi_mac_dinh: 3000000,
  diem_dau_vao_tu: 0 as number | string,
  diem_dau_vao_den: '' as number | string,
})

const columns = [
  { key: 'id', label: 'Mã KH', sortable: true },
  { key: 'ten_lo_trinh', label: 'Lộ trình', sortable: true },
  { key: 'thu_tu', label: 'Thứ tự', sortable: true },
  { key: 'ten_khoa_hoc', label: 'Tên khóa học', sortable: true },
  { key: 'so_buoi', label: 'Tổng buổi', sortable: true },
  { key: 'so_buoi_tuan', label: 'Buổi / tuần', sortable: true },
  { key: 'hoc_phi_mac_dinh', label: 'Học phí', sortable: true },
  { key: 'diem_dau_vao', label: 'Mức điểm đầu vào' },
  { key: 'actions', label: 'Thao tác', width: '110px' },
]

const filteredCourses = computed(() => {
  return courses.value.filter((c) => {
    const matchName = !search.value.trim() || c.ten_khoa_hoc?.toLowerCase().includes(search.value.toLowerCase())
    const matchRoadmap = !selectedRoadmapFilter.value || c.lo_trinh_id === selectedRoadmapFilter.value
    return matchName && matchRoadmap
  })
})

const fetchRoadmaps = async () => {
  try {
    const res: any = await api.get('/roadmaps')
    roadmaps.value = res.data || res
  } catch (err: any) {
    notify({ message: 'Lỗi tải danh sách lộ trình', color: 'danger' })
  }
}

const fetchCourses = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/courses')
    courses.value = res.data || res
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi tải danh sách khóa học', color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  if (roadmaps.value.length === 0) {
    return notify({ message: 'Vui lòng tạo ít nhất một lộ trình trước khi thêm khóa học!', color: 'warning' })
  }
  isEdit.value = false
  editingId.value = null
  form.lo_trinh_id = roadmaps.value[0]?.id ?? null
  form.ten_khoa_hoc = ''
  form.thu_tu = 1
  form.so_buoi = 24
  form.so_buoi_tuan = 3
  form.hoc_phi_mac_dinh = 3000000
  form.diem_dau_vao_tu = 0
  form.diem_dau_vao_den = ''
  showModal.value = true
}

const openEditModal = (row: any) => {
  isEdit.value = true
  editingId.value = row.id
  form.lo_trinh_id = row.lo_trinh_id
  form.ten_khoa_hoc = row.ten_khoa_hoc
  form.thu_tu = row.thu_tu
  form.so_buoi = row.so_buoi
  form.so_buoi_tuan = row.so_buoi_tuan ?? 3
  form.hoc_phi_mac_dinh = Number(row.hoc_phi_mac_dinh)
  form.diem_dau_vao_tu = row.diem_dau_vao_tu ?? 0
  form.diem_dau_vao_den = row.diem_dau_vao_den ?? ''
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.lo_trinh_id?.trim()) {
    return notify({ message: 'Vui lòng chọn lộ trình đào tạo', color: 'warning' })
  }
  if (!form.ten_khoa_hoc.trim() || form.so_buoi <= 0 || form.so_buoi_tuan < 1 || form.so_buoi_tuan > 7) {
    return notify({ message: 'Vui lòng điền tên khóa học, tổng số buổi và số buổi/tuần (1-7) hợp lệ', color: 'warning' })
  }

  const diemTu = form.diem_dau_vao_tu !== '' && form.diem_dau_vao_tu !== null ? Number(form.diem_dau_vao_tu) : 0
  const diemDen = form.diem_dau_vao_den !== '' && form.diem_dau_vao_den !== null ? Number(form.diem_dau_vao_den) : null

  if (diemTu < 0 || (diemDen !== null && diemDen < diemTu)) {
    return notify({ message: 'Điểm đầu vào đến phải lớn hơn hoặc bằng điểm đầu vào từ', color: 'warning' })
  }

  const payload = {
    lo_trinh_id: form.lo_trinh_id.trim(),
    ten_khoa_hoc: form.ten_khoa_hoc.trim(),
    thu_tu: Number(form.thu_tu) || 1,
    so_buoi: Number(form.so_buoi),
    so_buoi_tuan: Number(form.so_buoi_tuan),
    hoc_phi_mac_dinh: Number(form.hoc_phi_mac_dinh) || 0,
    diem_dau_vao_tu: diemTu,
    diem_dau_vao_den: diemDen,
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/courses/${editingId.value}`, payload)
      notify({ message: 'Cập nhật khóa học thành công', color: 'success' })
    } else {
      await api.post('/courses', payload)
      notify({ message: 'Thêm khóa học thành công', color: 'success' })
    }
    showModal.value = false
    await fetchCourses()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Thao tác thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id: string) => {
  if (!confirm('Bạn có chắc chắn muốn ngừng hoạt động khóa học này?')) return
  try {
    await api.put(`/courses/${id}`, { trang_thai: 'Ngừng hoạt động' })
    notify({ message: 'Đã xóa khóa học', color: 'success' })
    await fetchCourses()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Không thể xóa khóa học', color: 'danger' })
  }
}

onMounted(async () => {
  await fetchRoadmaps()
  await fetchCourses()
})
</script>