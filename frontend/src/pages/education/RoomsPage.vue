<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ PHÒNG HỌC</span>
      <VaButton icon="add" @click="openCreateModal">Thêm phòng học</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="mb-4" style="max-width: 320px;">
        <VaInput v-model="search" placeholder="Tìm theo mã hoặc tên phòng..." clearable />
      </div>

      <VaDataTable 
        :items="filteredRooms" 
        :columns="columns" 
        :loading="loading" 
        no-data-html="Chưa có dữ liệu phòng học"
      >
        <template #cell(actions)="{ rowData }">
          <VaButton preset="plain" icon="edit" class="mr-2" @click="openEditModal(rowData)" />
          <VaButton preset="plain" icon="delete" color="danger" @click="handleDelete(rowData.id)" />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <VaModal 
    v-model="showModal" 
    :title="isEdit ? 'Cập nhật phòng học' : 'Thêm phòng học mới'" 
    hide-default-actions
  >
    <div class="flex flex-col gap-4 my-2">
      <VaInput 
        v-model="form.ten_phong" 
        label="Tên phòng học *" 
        placeholder="VD: Phòng A101"
        :rules="[(v: string) => !!v?.trim() || 'Vui lòng nhập tên phòng']" 
      />
      <VaInput 
        v-model.number="form.suc_chua" 
        type="number" 
        label="Sức chứa (học viên) *" 
        placeholder="VD: 25"
        :rules="[(v: number) => v > 0 || 'Sức chứa phải lớn hơn 0']"
      />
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
const rooms = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  ten_phong: '',
  suc_chua: 20,
})

const columns = [
  { key: 'id', label: 'Mã phòng', sortable: true, width: '130px' },
  { key: 'ten_phong', label: 'Tên phòng', sortable: true },
  { key: 'suc_chua', label: 'Sức chứa', sortable: true },
  { key: 'actions', label: 'Thao tác', width: '120px' },
]

const filteredRooms = computed(() => {
  const kw = search.value.trim().toLowerCase()
  if (!kw) return rooms.value
  return rooms.value.filter(
    (r) =>
      r.ten_phong?.toLowerCase().includes(kw) ||
      r.id?.toLowerCase().includes(kw)
  )
})

// Gọi API lấy danh sách phòng học
const fetchRooms = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/rooms')
    rooms.value = res.data || res
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải danh sách phòng học',
      color: 'danger',
    })
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  isEdit.value = false
  editingId.value = null
  form.ten_phong = ''
  form.suc_chua = 20
  showModal.value = true
}

const openEditModal = (row: any) => {
  isEdit.value = true
  editingId.value = row.id
  form.ten_phong = row.ten_phong
  form.suc_chua = Number(row.suc_chua)
  showModal.value = true
}

// Xử lý Thêm / Sửa
const handleSubmit = async () => {
  if (!form.ten_phong.trim() || form.suc_chua <= 0) {
    return notify({ message: 'Vui lòng nhập tên phòng và sức chứa hợp lệ', color: 'warning' })
  }

  const payload = {
    ten_phong: form.ten_phong.trim(),
    suc_chua: Number(form.suc_chua),
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/rooms/${editingId.value}`, payload)
      notify({ message: 'Cập nhật phòng học thành công', color: 'success' })
    } else {
      await api.post('/rooms', payload)
      notify({ message: 'Thêm phòng học thành công', color: 'success' })
    }
    showModal.value = false
    await fetchRooms()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Thao tác thất bại',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

// Xử lý Xóa
const handleDelete = async (id: string) => {
  if (!confirm('Bạn có chắc chắn muốn xóa phòng học này?')) return
  try {
    await api.delete(`/rooms/${id}`)
    notify({ message: 'Đã xóa phòng học', color: 'success' })
    await fetchRooms()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Không thể xóa phòng học đang được sử dụng',
      color: 'danger',
    })
  }
}

onMounted(fetchRooms)
</script>