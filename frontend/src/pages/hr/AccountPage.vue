<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Quản lý tài khoản hệ thống</h1>
        <p class="text-sm text-[var(--va-secondary)]">Cấp tài khoản nhân sự, gán vai trò và khóa/mở khóa truy cập</p>
      </div>
      <VaButton color="primary" icon="person_add" @click="openCreate">Cấp tài khoản mới</VaButton>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-4 gap-3">
          <VaInput v-model="search" label="Tìm kiếm" placeholder="Username, họ tên, mã TK..." clearable />
          <VaSelect
            v-model="roleFilter"
            :options="[
              { value: '', text: 'Tất cả vai trò' },
              { value: 'DAO_TAO', text: 'Đào tạo' },
              { value: 'KE_TOAN', text: 'Kế toán' },
              { value: 'NHAN_SU', text: 'Nhân sự' },
              { value: 'GIANG_VIEN', text: 'Giảng viên' },
              { value: 'HOC_VIEN', text: 'Học viên' },
            ]"
            value-by="value"
            text-by="text"
            label="Vai trò"
          />
          <VaSelect
            v-model="statusFilter"
            :options="[
              { value: '', text: 'Tất cả trạng thái' },
              { value: 'HOAT_DONG', text: 'Hoạt động' },
              { value: 'DA_KHOA', text: 'Đã khóa' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchAccounts">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable :items="accounts" :columns="columns" :loading="loading" no-data-html="Không có tài khoản phù hợp">
          <template #cell(TenDangNhap)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenDangNhap }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaTaiKhoan }}</div>
          </template>
          <template #cell(HoTen)="{ rowData }">
            <div>{{ rowData.HoTen }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaNhanSu || rowData.MaHocVien || '' }}</div>
          </template>
          <template #cell(TenVaiTro)="{ rowData }">
            <VaBadge :text="rowData.TenVaiTro" color="info" />
          </template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="rowData.TrangThai === 'HOAT_DONG' ? 'Hoạt động' : 'Đã khóa'"
              :color="rowData.TrangThai === 'HOAT_DONG' ? 'success' : 'danger'"
            />
          </template>
          <template #cell(actions)="{ rowData }">
            <VaButton
              v-if="rowData.TrangThai === 'HOAT_DONG'"
              size="small"
              color="danger"
              preset="secondary"
              icon="lock"
              @click="openToggle(rowData, 'DA_KHOA')"
            >
              Khóa
            </VaButton>
            <VaButton
              v-else
              size="small"
              color="success"
              preset="secondary"
              icon="lock_open"
              @click="openToggle(rowData, 'HOAT_DONG')"
            >
              Mở khóa
            </VaButton>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <!-- Modal Cấp tài khoản mới -->
    <VaModal v-model="showCreateModal" title="Cấp tài khoản nhân sự mới" hide-default-actions>
      <form class="space-y-3" @submit.prevent="submitCreate">
        <VaSelect
          v-model="createForm.MaNhanSu"
          :options="unassignedStaffOptions"
          value-by="value"
          text-by="text"
          label="Chọn hồ sơ nhân sự chưa có tài khoản *"
          placeholder="Chọn nhân sự..."
        />
        <VaSelect
          v-model="createForm.MaVaiTro"
          :options="[
            { value: 'DAO_TAO', text: 'Nhân viên Đào tạo (DAO_TAO)' },
            { value: 'KE_TOAN', text: 'Nhân viên Kế toán (KE_TOAN)' },
            { value: 'NHAN_SU', text: 'Nhân viên Nhân sự (NHAN_SU)' },
            { value: 'GIANG_VIEN', text: 'Giảng viên (GIANG_VIEN)' },
          ]"
          value-by="value"
          text-by="text"
          label="Vai trò hệ thống *"
        />
        <VaInput v-model="createForm.TenDangNhap" label="Tên đăng nhập *" placeholder="Ví dụ: gv04" required />
        <VaInput
          v-model="createForm.MatKhau"
          label="Mật khẩu ban đầu *"
          type="password"
          placeholder="Tối thiểu 6 ký tự..."
          required
        />
        <div class="flex justify-end gap-2 pt-3">
          <VaButton preset="secondary" @click="showCreateModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Cấp tài khoản</VaButton>
        </div>
      </form>
    </VaModal>

    <!-- Modal Khóa / Mở khóa tài khoản -->
    <VaModal
      v-model="showToggleModal"
      :title="targetStatus === 'DA_KHOA' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'"
      hide-default-actions
      size="small"
    >
      <div class="space-y-3">
        <p class="text-sm">
          Tài khoản: <strong>{{ selectedAcc?.TenDangNhap }}</strong> ({{ selectedAcc?.HoTen }}).
          Thao tác sẽ được ghi vào nhật ký hệ thống.
        </p>
        <VaTextarea v-model="toggleReason" label="Lý do thao tác *" placeholder="Nhập lý do bắt buộc..." required />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showToggleModal = false">Hủy</VaButton>
          <VaButton :color="targetStatus === 'DA_KHOA' ? 'danger' : 'success'" :loading="saving" @click="confirmToggle">
            Xác nhận
          </VaButton>
        </div>
      </div>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()

const accounts = ref<any[]>([])
const unassignedStaff = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const roleFilter = ref('')
const statusFilter = ref('')

const showCreateModal = ref(false)
const createForm = ref({
  MaNhanSu: '',
  MaVaiTro: 'GIANG_VIEN',
  TenDangNhap: '',
  MatKhau: '123456',
})

const showToggleModal = ref(false)
const selectedAcc = ref<any>(null)
const targetStatus = ref<'HOAT_DONG' | 'DA_KHOA'>('DA_KHOA')
const toggleReason = ref('')

const columns = [
  { key: 'TenDangNhap', label: 'Tên đăng nhập' },
  { key: 'HoTen', label: 'Chủ sở hữu' },
  { key: 'TenVaiTro', label: 'Vai trò' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const unassignedStaffOptions = computed(() =>
  unassignedStaff.value.map((s) => ({
    value: s.MaNhanSu,
    text: `${s.HoTen} (${s.MaNhanSu} - ${s.ChuyenMon || 'Nhân sự'})`,
  })),
)

const fetchAccounts = async () => {
  loading.value = true
  try {
    const res = await api.get('/hr/accounts', {
      params: { search: search.value, maVaiTro: roleFilter.value, trangThai: statusFilter.value },
    })
    accounts.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCreate = async () => {
  try {
    const res = await api.get('/hr/staff-without-account')
    unassignedStaff.value = res.data || []
    createForm.value = { MaNhanSu: '', MaVaiTro: 'GIANG_VIEN', TenDangNhap: '', MatKhau: '123456' }
    showCreateModal.value = true
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  }
}

const submitCreate = async () => {
  saving.value = true
  try {
    const res = await api.post('/hr/accounts', createForm.value)
    notify({ message: res.message, color: 'success' })
    showCreateModal.value = false
    await fetchAccounts()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openToggle = (row: any, status: 'HOAT_DONG' | 'DA_KHOA') => {
  selectedAcc.value = row
  targetStatus.value = status
  toggleReason.value = ''
  showToggleModal.value = true
}

const confirmToggle = async () => {
  if (!toggleReason.value.trim()) {
    return notify({ message: 'Vui lòng nhập lý do', color: 'warning' })
  }
  saving.value = true
  try {
    const res = await api.patch(`/hr/accounts/${selectedAcc.value.MaTaiKhoan}/status`, {
      TrangThai: targetStatus.value,
      LyDo: toggleReason.value.trim(),
    })
    notify({ message: res.message, color: 'success' })
    showToggleModal.value = false
    await fetchAccounts()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([search, roleFilter, statusFilter], fetchAccounts)
onMounted(fetchAccounts)
</script>
