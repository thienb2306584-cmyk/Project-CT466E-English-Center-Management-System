<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ THU HỌC PHÍ & CÔNG NỢ</span>
      <VaButton icon="payments" @click="openPaymentModal(null)">Lập phiếu thu học phí</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 320px;">
          <VaInput v-model="search" placeholder="Tìm theo mã ĐK, mã HV hoặc tên học viên..." clearable />
        </div>
        <div style="width: 240px;">
          <VaSelect
            v-model="debtFilter"
            :options="[
              { text: 'Tất cả hồ sơ', value: 'ALL' },
              { text: 'Chờ đóng học phí', value: 'DEBT' },
              { text: 'Đã đóng đủ', value: 'PAID' },
            ]"
            text-by="text"
            value-by="value"
          />
        </div>
      </div>

      <!-- Bảng danh sách hồ sơ đăng ký lộ trình & trạng thái học phí -->
      <VaDataTable
        :items="filteredRecords"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có hồ sơ đăng ký lộ trình nào"
      >
        <template #cell(stt)="{ rowIndex }">
          {{ rowIndex + 1 }}
        </template>

        <template #cell(tong_hoc_phi)="{ rowData }">
          <span class="font-semibold">{{ formatCurrency(rowData.tong_hoc_phi) }}</span>
        </template>

        <template #cell(ngay_xac_nhan_dong_du)="{ rowData }">
          {{
            rowData.ngay_xac_nhan_dong_du
              ? new Date(rowData.ngay_xac_nhan_dong_du).toLocaleDateString('vi-VN')
              : '—'
          }}
        </template>

        <template #cell(trang_thai_phi)="{ rowData }">
          <VaBadge
            :text="isPaid(rowData) ? 'Đã đóng đủ' : 'Chờ đóng học phí'"
            :color="isPaid(rowData) ? 'success' : 'warning'"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton
            v-if="!isPaid(rowData)"
            preset="plain"
            icon="add_card"
            color="success"
            title="Xác nhận thu học phí trọn gói"
            class="mr-2"
            @click="openPaymentModal(rowData)"
          />
          <VaButton
            preset="plain"
            icon="receipt_long"
            title="Lịch sử giao dịch"
            @click="openHistoryModal(rowData)"
          />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <!-- Modal Lập phiếu thu / Hoàn học phí -->
  <VaModal
    v-model="showPayModal"
    title="Ghi nhận giao dịch học phí"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <VaSelect
        v-model="payForm.dang_ky_lo_trinh_id"
        label="Hồ sơ đăng ký lộ trình *"
        :options="records"
        :text-by="(item: any) => `${item.id} | ${item.ma_hoc_vien} - ${item.ho_ten} (${item.ten_khoa_bat_dau || item.ten_khoa_hoc || ''})`"
        value-by="id"
        placeholder="Chọn học viên cần lập phiếu"
      />

      <VaSelect
        v-model="payForm.loai_giao_dich"
        label="Loại giao dịch *"
        :options="['Thu học phí', 'Hoàn học phí']"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model.number="payForm.so_tien"
          type="number"
          label="Số tiền trọn gói (VNĐ) *"
          :readonly="payForm.loai_giao_dich === 'Thu học phí'"
          :rules="[(v: number) => v > 0 || 'Số tiền phải lớn hơn 0']"
        />
        <VaInput
          v-model="payForm.so_bien_lai"
          label="Số biên lai"
          placeholder="VD: BL-2026-001"
        />
      </div>

      <VaInput
        v-model="payForm.ghi_chu"
        label="Ghi chú giao dịch"
        placeholder="VD: Chuyển khoản Vietcombank / Tiền mặt"
      />

      <div v-if="payForm.loai_giao_dich === 'Thu học phí'" class="p-3 rounded bg-blue-50 text-xs text-primary">
        Lưu ý: Hệ thống thu học phí trọn gói 1 lần theo đúng tổng học phí lộ trình và tự động cấp tài khoản đăng nhập cho học viên.
      </div>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showPayModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handlePaySubmit">Xác nhận giao dịch</VaButton>
    </template>
  </VaModal>

  <!-- Modal Lịch sử biên lai -->
  <VaModal
    v-model="showHistoryModal"
    :title="`Lịch sử giao dịch - ${currentRecord?.ho_ten || ''}`"
    hide-default-actions
    size="large"
  >
    <VaDataTable
      :items="transactions"
      :columns="historyColumns"
      :loading="loadingHistory"
      no-data-html="Chưa có giao dịch nào"
    >
      <template #cell(so_tien)="{ rowData }">
        {{ formatCurrency(rowData.so_tien) }}
      </template>
      <template #cell(ngay_giao_dich)="{ rowData }">
        {{ rowData.ngay_giao_dich ? new Date(rowData.ngay_giao_dich).toLocaleString('vi-VN') : '' }}
      </template>
    </VaDataTable>

    <template #footer>
      <VaButton @click="showHistoryModal = false">Đóng</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

// Kiểm tra đúng prefix route bên Backend của bạn (VD: '/enrollments' hoặc '/tuyen-sinh')
const ENROLLMENT_API = '/enrollments'
const FEE_API = '/fees'

const records = ref<any[]>([])
const transactions = ref<any[]>([])
const loading = ref(false)
const loadingHistory = ref(false)
const submitting = ref(false)

const search = ref('')
const debtFilter = ref('ALL')
const showPayModal = ref(false)
const showHistoryModal = ref(false)
const currentRecord = ref<any>(null)

const payForm = reactive({
  dang_ky_lo_trinh_id: null as string | null,
  loai_giao_dich: 'Thu học phí',
  so_tien: 0,
  so_bien_lai: '',
  ghi_chu: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'id', label: 'Mã ĐK', sortable: true },
  { key: 'ma_hoc_vien', label: 'Mã HV', sortable: true },
  { key: 'ho_ten', label: 'Học viên', sortable: true },
  { key: 'ten_khoa_bat_dau', label: 'Khóa bắt đầu', sortable: true },
  { key: 'tong_hoc_phi', label: 'Tổng học phí', sortable: true },
  { key: 'ngay_xac_nhan_dong_du', label: 'Ngày đóng đủ', sortable: true },
  { key: 'trang_thai_phi', label: 'Trạng thái HP' },
  { key: 'actions', label: 'Thao tác', width: '110px' },
]

const historyColumns = [
  { key: 'id', label: 'Mã GD' },
  { key: 'so_bien_lai', label: 'Số biên lai' },
  { key: 'loai_giao_dich', label: 'Loại giao dịch' },
  { key: 'so_tien', label: 'Số tiền' },
  { key: 'ngay_giao_dich', label: 'Thời gian' },
  { key: 'ghi_chu', label: 'Ghi chú' },
]

const formatCurrency = (val: number | string) => {
  return `${Number(val || 0).toLocaleString('vi-VN')} VNĐ`
}

// Kiểm tra hồ sơ đã đóng đủ học phí chưa dựa vào ngay_xac_nhan_dong_du
const isPaid = (row: any) => Boolean(row.ngay_xac_nhan_dong_du)

const filteredRecords = computed(() => {
  return records.value.filter((r) => {
    const q = search.value.toLowerCase().trim()
    const matchText =
      !q ||
      r.ho_ten?.toLowerCase().includes(q) ||
      r.ma_hoc_vien?.toLowerCase().includes(q) ||
      r.id?.toLowerCase().includes(q)
    const paid = isPaid(r)
    const matchDebt =
      debtFilter.value === 'ALL' ||
      (debtFilter.value === 'DEBT' && !paid) ||
      (debtFilter.value === 'PAID' && paid)
    return matchText && matchDebt
  })
})

// Tự động điền đúng số tiền trọn gói khi chọn hồ sơ đăng ký trên dropdown
watch(
  () => [payForm.dang_ky_lo_trinh_id, payForm.loai_giao_dich],
  ([newId]) => {
    if (!newId) return
    const found = records.value.find((r) => r.id === newId)
    if (found) {
      payForm.so_tien = Number(found.tong_hoc_phi || 0)
    }
  },
)

// Lấy danh sách hồ sơ đăng ký lộ trình (từ tuyenSinh.controller -> getAllDangKyLoTrinh)
const fetchFeeRecords = async () => {
  loading.value = true
  try {
    const res: any = await api.get(ENROLLMENT_API)
    records.value = res.data || res
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải dữ liệu hồ sơ học phí',
      color: 'danger',
    })
  } finally {
    loading.value = false
  }
}

const openPaymentModal = (row: any | null) => {
  // Mặc định chọn hồ sơ chưa đóng tiền đầu tiên nếu bấm từ nút trên cùng
  const target = row || records.value.find((r) => !isPaid(r)) || null
  payForm.dang_ky_lo_trinh_id = target ? target.id : null
  payForm.loai_giao_dich = 'Thu học phí'
  payForm.so_tien = target ? Number(target.tong_hoc_phi || 0) : 0
  payForm.so_bien_lai = `BL-${Date.now().toString().slice(-6)}`
  payForm.ghi_chu = ''
  showPayModal.value = true
}

const handlePaySubmit = async () => {
  if (!payForm.dang_ky_lo_trinh_id || payForm.so_tien <= 0) {
    return notify({ message: 'Vui lòng chọn hồ sơ học viên và số tiền hợp lệ', color: 'warning' })
  }

  // Lấy nhan_vien_id của người đang đăng nhập từ localStorage
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
  const nhanVienId = currentUser.nhan_vien_id || currentUser.ma_nhan_vien
  if (!nhanVienId) {
    return notify({
      message: 'Tài khoản hiện tại không gắn mã nhân viên nên không thể lập phiếu thu!',
      color: 'danger',
    })
  }

  submitting.value = true
  try {
    const res: any = await api.post(FEE_API, {
      dang_ky_lo_trinh_id: payForm.dang_ky_lo_trinh_id,
      nhan_vien_id: nhanVienId,
      loai_giao_dich: payForm.loai_giao_dich,
      so_tien: Number(payForm.so_tien),
      so_bien_lai: payForm.so_bien_lai?.trim() || null,
      ghi_chu: payForm.ghi_chu?.trim() || null,
    })

    const data = res.data || res
    if (data?.tai_khoan_moi_cap) {
      notify({
        message: `Thu học phí thành công! Đã cấp tài khoản HV: ${data.tai_khoan_moi_cap.username} (MK: ${data.tai_khoan_moi_cap.password_mac_dinh})`,
        color: 'success',
        duration: 8000,
      })
    } else {
      notify({
        message: res.message || 'Ghi nhận giao dịch học phí thành công',
        color: 'success',
      })
    }

    showPayModal.value = false
    await fetchFeeRecords()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi lưu giao dịch',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

const openHistoryModal = async (row: any) => {
  currentRecord.value = row
  showHistoryModal.value = true
  loadingHistory.value = true
  try {
    const res: any = await api.get(`${FEE_API}/debt/${row.id}`)
    const data = res.data || res
    transactions.value = data.lich_su_giao_dich || []
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Không tải được lịch sử giao dịch',
      color: 'danger',
    })
  } finally {
    loadingHistory.value = false
  }
}

onMounted(fetchFeeRecords)
</script>