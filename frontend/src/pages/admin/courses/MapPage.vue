<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ LỘ TRÌNH</span>
      <VaButton icon="add" @click="openCreateModal">Thêm lộ trình</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="mb-4" style="max-width: 320px;">
        <VaInput v-model="search" placeholder="Tìm theo tên lộ trình..." clearable />
      </div>

      <VaDataTable 
        :items="filteredRooms" 
        :columns="columns" 
        :loading="loading" 
        no-data-html="Chưa có dữ liệu lộ trình"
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
    :title="isEdit ? 'Cập nhật lộ trình' : 'Thêm lộ trình mới'" 
    hide-default-actions
>
    <div class="flex flex-col gap-4 my-2">
      <VaInput 
        v-model="form.ten_lo_trinh" 
        label="Tên lộ trình *" 
        placeholder="VD: lộ trình IELTS 6 tháng"
        :rules="[(v: string) => !!v || 'Vui lòng nhập tên lộ trình']" 
      />
    <VaInput 
        v-model="form.mo_ta"  
        label="Mô tả *" 
        placeholder="Lộ trình này cung cấp..."
        :rules="[(v: string) => !!v || 'Vui lòng nhập mô tả']"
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
import api from '../../../services/api' 

const { init: notify } = useToast()
const rooms = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({
  ten_lo_trinh: '',
  mo_ta: '',
})

const columns = [
  { key: 'id', label: 'ID', sortable: true },
  { key: 'ten_lo_trinh', label: 'Tên lộ trình', sortable: true },
  { key: 'mo_ta', label: 'Mô tả', sortable: true },
  { key: 'actions', label: 'Thao tác', width: '120px' },
]


const filteredRooms = computed(() => {
  if (!search.value.trim()) return rooms.value
  return rooms.value.filter((r) => r.ten_lo_trinh.toLowerCase().includes(search.value.toLowerCase()))
})

const fetchRooms = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/roadmaps')
    rooms.value = res.data || res
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi tải danh sách lộ trình', color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  isEdit.value = false
  editingId.value = null
  form.ten_lo_trinh = ''
  form.mo_ta = ''
  showModal.value = true
}

const openEditModal = (row: any) => {
  isEdit.value = true
  editingId.value = row.id
  form.ten_lo_trinh = row.ten_lo_trinh
  form.mo_ta = row.mo_ta
  showModal.value = true
}


const handleSubmit = async () => {
  if (!form.ten_lo_trinh.trim() || !form.mo_ta.trim()) {
    return notify({ message: 'Vui lòng nhập tên lộ trình và mô tả hợp lệ', color: 'warning' })
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/roadmaps/${editingId.value}`, form)
      notify({ message: 'Cập nhật lộ trình thành công', color: 'success' })
    } else {
      await api.post('/roadmaps', form)
      notify({ message: 'Thêm lộ trình thành công', color: 'success' })
    }
    showModal.value = false
    fetchRooms()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Thao tác thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id: number) => {
  if (!confirm('Bạn có chắc chắn muốn xóa lộ trình này?')) return
  try {
    await api.put(`/roadmaps/${id}`, { trang_thai: 'Ngừng hoạt động' })
    notify({ message: 'Đã xóa lộ trình', color: 'success' })
    fetchRooms()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Không thể xóa lộ trình', color: 'danger' })
  }
}

onMounted(fetchRooms)
</script>