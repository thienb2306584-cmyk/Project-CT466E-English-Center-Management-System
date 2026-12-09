<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Quản lý hồ sơ nhân viên & giảng viên</h1>
        <p class="text-sm text-[var(--va-secondary)]">Thêm mới, cập nhật lý lịch, chuyên môn và trạng thái công tác</p>
      </div>
      <VaButton color="primary" icon="person_add" @click="openCreate">Thêm nhân sự</VaButton>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-3 gap-3">
          <VaInput v-model="search" label="Tìm kiếm" placeholder="Mã NS, họ tên, SĐT, email..." clearable />
          <VaSelect
            v-model="statusFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái' },
              { value: 'DANG_LAM_VIEC', text: 'Đang làm việc' },
              { value: 'DA_NGHI_VIEC', text: 'Đã nghỉ việc' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái công tác"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchStaff">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable :items="staffList" :columns="columns" :loading="loading" no-data-html="Không có hồ sơ nhân sự nào">
          <template #cell(HoTen)="{ rowData }">
            <div class="font-semibold">{{ rowData.HoTen }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaNhanSu }}</div>
          </template>
          <template #cell(LienHe)="{ rowData }">
            <div class="text-sm">{{ rowData.SoDienThoai }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.Email }}</div>
          </template>
          <template #cell(ChuyenMon)="{ rowData }">
            <div>{{ rowData.ChuyenMon || '—' }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.TrinhDo || '' }}</div>
          </template>
          <template #cell(TaiKhoan)="{ rowData }">
            <VaBadge v-if="rowData.TenDangNhap" :text="`${rowData.TenDangNhap} (${rowData.MaVaiTro})`" color="info" />
            <span v-else class="text-xs text-[var(--va-secondary)]">Chưa cấp TK</span>
          </template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="rowData.TrangThai === 'DANG_LAM_VIEC' ? 'Đang làm việc' : 'Đã nghỉ việc'"
              :color="rowData.TrangThai === 'DANG_LAM_VIEC' ? 'success' : 'warning'"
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

    <!-- Modal Thêm / Sửa nhân sự -->
    <VaModal v-model="showFormModal" :title="isEdit ? 'Cập nhật hồ sơ nhân sự' : 'Thêm hồ sơ nhân sự'" hide-default-actions>
      <form class="space-y-3" @submit.prevent="submitForm">
        <VaInput v-model="form.HoTen" label="Họ và tên *" required />
        <div class="grid sm:grid-cols-2 gap-3">
          <VaInput v-model="form.SoDienThoai" label="Số điện thoại *" required />
          <VaInput v-model="form.Email" label="Email *" type="email" required />
          <VaInput v-model="form.NgaySinh" label="Ngày sinh" type="date" />
          <VaSelect
            v-model="form.GioiTinh"
            :options="[
              { value: 'NAM', text: 'Nam' },
              { value: 'NU', text: 'Nữ' },
              { value: 'KHAC', text: 'Khác' },
            ]"
            value-by="value"
            text-by="text"
            label="Giới tính"
          />
          <VaInput v-model="form.ChuyenMon" label="Chuyên môn" placeholder="VD: IELTS, TOEIC, Kế toán" />
          <VaInput v-model="form.TrinhDo" label="Trình độ / Chứng chỉ" placeholder="VD: Thạc sĩ, IELTS 8.5" />
          <VaInput v-model="form.NgayVaoLam" label="Ngày vào làm" type="date" />
          <VaSelect
            v-if="isEdit"
            v-model="form.TrangThai"
            :options="[
              { value: 'DANG_LAM_VIEC', text: 'Đang làm việc' },
              { value: 'DA_NGHI_VIEC', text: 'Đã nghỉ việc' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái"
          />
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <VaButton preset="secondary" @click="showFormModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">{{ isEdit ? 'Lưu thay đổi' : 'Tạo hồ sơ' }}</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Xóa mềm có lý do -->
    <VaModal v-model="showDeleteModal" title="Xác nhận xóa mềm hồ sơ nhân sự" hide-default-actions size="small">
      <div class="space-y-3">
        <p class="text-sm">
          Bạn đang thao tác xóa mềm nhân sự <strong>{{ selectedStaff?.HoTen }}</strong> ({{ selectedStaff?.MaNhanSu }}).
          Hệ thống sẽ lưu lý do vào nhật ký.
        </p>
        <VaTextarea v-model="deleteReason" label="Lý do xóa *" placeholder="Nhập lý do bắt buộc..." required />
        <div class="flex justify-end gap-2 pt-2">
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

const staffList = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const statusFilter = ref('')

const showFormModal = ref(false)
const isEdit = ref(false)
const editingId = ref('')
const form = ref({
  HoTen: '',
  NgaySinh: '',
  GioiTinh: 'NAM',
  SoDienThoai: '',
  Email: '',
  ChuyenMon: '',
  TrinhDo: '',
  NgayVaoLam: '',
  TrangThai: 'DANG_LAM_VIEC',
})

const showDeleteModal = ref(false)
const selectedStaff = ref<any>(null)
const deleteReason = ref('')

const columns = [
  { key: 'HoTen', label: 'Họ tên / Mã NS' },
  { key: 'LienHe', label: 'Liên hệ' },
  { key: 'ChuyenMon', label: 'Chuyên môn & Trình độ' },
  { key: 'TaiKhoan', label: 'Tài khoản' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const fetchStaff = async () => {
  loading.value = true
  try {
    const res = await api.get('/hr/staff', {
      params: { search: search.value, trangThai: statusFilter.value },
    })
    staffList.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  editingId.value = ''
  form.value = {
    HoTen: '',
    NgaySinh: '',
    GioiTinh: 'NAM',
    SoDienThoai: '',
    Email: '',
    ChuyenMon: '',
    TrinhDo: '',
    NgayVaoLam: new Date().toISOString().slice(0, 10),
    TrangThai: 'DANG_LAM_VIEC',
  }
  showFormModal.value = true
}

const openEdit = (row: any) => {
  isEdit.value = true
  editingId.value = row.MaNhanSu
  form.value = {
    HoTen: row.HoTen || '',
    NgaySinh: row.NgaySinh ? String(row.NgaySinh).slice(0, 10) : '',
    GioiTinh: row.GioiTinh || 'NAM',
    SoDienThoai: row.SoDienThoai || '',
    Email: row.Email || '',
    ChuyenMon: row.ChuyenMon || '',
    TrinhDo: row.TrinhDo || '',
    NgayVaoLam: row.NgayVaoLam ? String(row.NgayVaoLam).slice(0, 10) : '',
    TrangThai: row.TrangThai || 'DANG_LAM_VIEC',
  }
  showFormModal.value = true
}

const submitForm = async () => {
  saving.value = true
  try {
    if (isEdit.value) {
      const res = await api.put(`/hr/staff/${editingId.value}`, form.value)
      notify({ message: res.message, color: 'success' })
    } else {
      const res = await api.post('/hr/staff', form.value)
      notify({ message: res.message, color: 'success' })
    }
    showFormModal.value = false
    await fetchStaff()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openDelete = (row: any) => {
  selectedStaff.value = row
  deleteReason.value = ''
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  if (!deleteReason.value.trim()) {
    return notify({ message: 'Vui lòng nhập lý do xóa', color: 'warning' })
  }
  saving.value = true
  try {
    const res = await api.delete(`/hr/staff/${selectedStaff.value.MaNhanSu}`, {
      data: { LyDo: deleteReason.value.trim() },
    })
    notify({ message: res.message, color: 'success' })
    showDeleteModal.value = false
    await fetchStaff()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([search, statusFilter], fetchStaff)
onMounted(fetchStaff)
</script>
