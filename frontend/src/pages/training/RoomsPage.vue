<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Quản lý Phòng học</h1>
        <p class="text-sm text-[var(--va-secondary)]">Danh mục phòng học, sức chứa tối đa và trạng thái bảo trì</p>
      </div>
      <VaButton color="primary" icon="add" @click="openCreate">Thêm phòng học</VaButton>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <VaInput v-model="search" placeholder="Tìm mã hoặc tên phòng..." clearable class="w-full sm:w-80" />

        <VaDataTable :items="rooms" :columns="columns" :loading="loading" no-data-html="Chưa có phòng học">
          <template #cell(SucChua)="{ rowData }">{{ rowData.SucChua }} học viên</template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="rowData.TrangThai === 'SAN_SANG' ? 'Sẵn sàng' : 'Bảo trì'"
              :color="rowData.TrangThai === 'SAN_SANG' ? 'success' : 'warning'"
            />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex gap-2">
              <VaButton size="small" preset="secondary" icon="edit" @click="openEdit(rowData)" />
              <VaButton size="small" preset="secondary" color="danger" icon="delete" @click="openDelete(rowData)" />
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal
      v-model="showModal"
      :title="isEdit ? 'Cập nhật phòng học' : 'Thêm phòng học mới'"
      hide-default-actions
      size="small"
    >
      <form class="space-y-3" @submit.prevent="submitForm">
        <VaInput
          v-model="form.MaPhong"
          label="Mã phòng (để trống để tự sinh)"
          placeholder="VD: P301"
          :disabled="isEdit"
        />
        <VaInput v-model="form.TenPhong" label="Tên phòng học *" required />
        <VaInput v-model.number="form.SucChua" type="number" min="1" label="Sức chứa tối đa *" required />
        <VaSelect
          v-if="isEdit"
          v-model="form.TrangThai"
          :options="[
            { value: 'SAN_SANG', text: 'Sẵn sàng' },
            { value: 'BAO_TRI', text: 'Đang bảo trì' },
          ]"
          value-by="value"
          text-by="text"
          label="Trạng thái"
        />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu</VaButton>
        </div>
      </form>
    </VaModal>

    <VaModal v-model="showDeleteModal" title="Xác nhận xóa phòng học" hide-default-actions size="small">
      <div class="space-y-3">
        <p class="text-sm">
          Xóa mềm phòng <strong>{{ selectedRoom?.TenPhong }}</strong
          >:
        </p>
        <VaTextarea v-model="deleteReason" label="Lý do xóa *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showDeleteModal = false">Hủy</VaButton>
          <VaButton color="danger" :loading="saving" @click="confirmDelete">Xác nhận xóa</VaButton>
        </div>
      </div>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const rooms = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')

const showModal = ref(false)
const isEdit = ref(false)
const form = ref({ MaPhong: '', TenPhong: '', SucChua: 20, TrangThai: 'SAN_SANG' })

const showDeleteModal = ref(false)
const selectedRoom = ref<any>(null)
const deleteReason = ref('')

const columns = [
  { key: 'MaPhong', label: 'Mã phòng' },
  { key: 'TenPhong', label: 'Tên phòng học' },
  { key: 'SucChua', label: 'Sức chứa' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const fetchRooms = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/rooms', { params: { search: search.value } })
    rooms.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = { MaPhong: '', TenPhong: '', SucChua: 20, TrangThai: 'SAN_SANG' }
  showModal.value = true
}

const openEdit = (r: any) => {
  isEdit.value = true
  form.value = { ...r }
  showModal.value = true
}

const submitForm = async () => {
  saving.value = true
  try {
    if (isEdit.value) {
      const res = await api.put(`/training/rooms/${form.value.MaPhong}`, form.value)
      notify({ message: res.message, color: 'success' })
    } else {
      const res = await api.post('/training/rooms', form.value)
      notify({ message: res.message, color: 'success' })
    }
    showModal.value = false
    await fetchRooms()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openDelete = (r: any) => {
  selectedRoom.value = r
  deleteReason.value = ''
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  if (!deleteReason.value.trim()) return notify({ message: 'Vui lòng nhập lý do', color: 'warning' })
  saving.value = true
  try {
    const res = await api.delete(`/training/rooms/${selectedRoom.value.MaPhong}`, {
      data: { LyDo: deleteReason.value.trim() },
    })
    notify({ message: res.message, color: 'success' })
    showDeleteModal.value = false
    await fetchRooms()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch(search, fetchRooms)
onMounted(fetchRooms)
</script>
