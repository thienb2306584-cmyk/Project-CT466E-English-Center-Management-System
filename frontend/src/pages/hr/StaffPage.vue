<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ NHÂN SỰ & GIẢNG VIÊN</span>
      <VaButton icon="person_add" @click="openModal()">Thêm nhân sự mới</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 300px;">
          <VaInput v-model="search" placeholder="Tìm theo mã NV, họ tên, SĐT..." clearable />
        </div>
        <div style="width: 220px;">
          <VaSelect
            v-model="selectedRole"
            :options="roleOptions"
            placeholder="Lọc theo vai trò"
            clearable
          />
        </div>
      </div>

      <VaDataTable
        :items="filteredStaffs"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu nhân sự"
      >
        <template #cell(stt)="{ rowIndex }">{{ rowIndex + 1 }}</template>

        <template #cell(luong_co_ban)="{ rowData }">
          {{ rowData.luong_co_ban ? Number(rowData.luong_co_ban).toLocaleString('vi-VN') + ' đ' : '—' }}
        </template>

        <template #cell(trang_thai)="{ rowData }">
          <VaBadge
            :text="rowData.trang_thai || 'Đang làm việc'"
            :color="rowData.trang_thai === 'Đang làm việc' ? 'success' : 'danger'"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <div class="flex gap-2">
            <VaButton preset="plain" icon="edit" @click="openModal(rowData)" />
            <VaButton
              v-if="rowData.trang_thai === 'Đang làm việc'"
              preset="plain"
              icon="block"
              color="danger"
              @click="handleToggleStatus(rowData)"
            />
          </div>
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <VaModal
    v-model="showModal"
    :title="isEdit ? 'Cập nhật thông tin nhân sự' : 'Thêm nhân sự & Cấp tài khoản'"
    hide-default-actions
    size="medium"
  >
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 my-2">
      <VaInput v-model="form.ho_ten" label="Họ và tên *" placeholder="Nguyễn Văn A" />
      <VaInput v-model="form.so_dien_thoai" label="Số điện thoại *" placeholder="0901234567" />
      <VaInput v-model="form.email" label="Email *" placeholder="nhanvien@center.edu.vn" />
      <VaSelect v-model="form.vai_tro" label="Chức vụ / Vai trò *" :options="roleOptions" />
      <VaInput v-model.number="form.luong_co_ban" label="Lương cơ bản (VNĐ)" type="number" />
      <VaInput v-model="form.chuyen_mon" label="Chuyên môn / Bằng cấp" placeholder="IELTS 8.0..." />

      <template v-if="!isEdit">
        <VaInput v-model="form.ten_dang_nhap" label="Tên đăng nhập *" placeholder="nguyenvana" />
        <VaInput v-model="form.mat_khau" label="Mật khẩu khởi tạo *" type="password" />
      </template>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">
        {{ isEdit ? 'Lưu thay đổi' : 'Tạo nhân sự' }}
      </VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

const staffs = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const selectedRole = ref<string | null>(null)
const showModal = ref(false)
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const roleOptions = ['Admin', 'DaoTao', 'KeToan', 'NhanSu', 'GiangVien']

const form = reactive({
  ho_ten: '',
  so_dien_thoai: '',
  email: '',
  vai_tro: 'GiangVien',
  luong_co_ban: 0,
  chuyen_mon: '',
  ten_dang_nhap: '',
  mat_khau: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_nhan_vien', label: 'Mã NV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'so_dien_thoai', label: 'Số điện thoại' },
  { key: 'vai_tro', label: 'Vai trò', sortable: true },
  { key: 'chuyen_mon', label: 'Chuyên môn' },
  { key: 'luong_co_ban', label: 'Lương cơ bản', sortable: true },
  { key: 'trang_thai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác', width: '100px' },
]

const filteredStaffs = computed(() => {
  return staffs.value.filter((s) => {
    const q = search.value.toLowerCase().trim()
    const matchText =
      !q ||
      s.ho_ten?.toLowerCase().includes(q) ||
      s.ma_nhan_vien?.toLowerCase().includes(q) ||
      s.so_dien_thoai?.includes(q)
    const matchRole = !selectedRole.value || s.vai_tro === selectedRole.value
    return matchText && matchRole
  })
})

const fetchStaffs = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/employees')
    staffs.value = res.data || res
  } catch (err: any) {
    console.warn('Lỗi tải danh sách nhân sự:', err)
  } finally {
    loading.value = false
  }
}

const openModal = (row: any = null) => {
  if (row) {
    isEdit.value = true
    editingId.value = row.id
    Object.assign(form, {
      ho_ten: row.ho_ten || '',
      so_dien_thoai: row.so_dien_thoai || '',
      email: row.email || '',
      vai_tro: row.vai_tro || 'GiangVien',
      luong_co_ban: Number(row.luong_co_ban) || 0,
      chuyen_mon: row.chuyen_mon || '',
    })
  } else {
    isEdit.value = false
    editingId.value = null
    Object.assign(form, {
      ho_ten: '',
      so_dien_thoai: '',
      email: '',
      vai_tro: 'GiangVien',
      luong_co_ban: 0,
      chuyen_mon: '',
      ten_dang_nhap: '',
      mat_khau: '',
    })
  }
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.ho_ten || !form.so_dien_thoai || !form.email) {
    return notify({ message: 'Vui lòng nhập đầy đủ họ tên, SĐT và email', color: 'warning' })
  }
  if (!isEdit.value && (!form.ten_dang_nhap || !form.mat_khau)) {
    return notify({ message: 'Vui lòng nhập tên đăng nhập và mật khẩu', color: 'warning' })
  }

  submitting.value = true
  try {
    if (isEdit.value && editingId.value) {
      await api.put(`/nhan-vien/${editingId.value}`, form)
      notify({ message: 'Cập nhật nhân sự thành công', color: 'success' })
    } else {
      await api.post('/nhan-vien', form)
      notify({ message: 'Thêm nhân sự thành công', color: 'success' })
    }
    showModal.value = false
    await fetchStaffs()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Thao tác thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const handleToggleStatus = async (row: any) => {
  if (!confirm(`Xác nhận cho nhân sự ${row.ho_ten} ngừng làm việc?`)) return
  try {
    await api.delete(`/nhan-vien/${row.id}`)
    notify({ message: 'Đã cập nhật trạng thái nhân sự', color: 'success' })
    await fetchStaffs()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi cập nhật trạng thái', color: 'danger' })
  }
}

onMounted(fetchStaffs)
</script>