<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ THU HỌC PHÍ & CÔNG NỢ</span>
      <VaButton icon="payments" @click="openPaymentModal(null)">Lập phiếu thu học phí</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 320px;">
          <VaInput v-model="search" placeholder="Tìm theo mã HV hoặc tên học viên..." clearable />
        </div>
        <div style="width: 240px;">
          <VaSelect
            v-model="debtFilter"
            :options="[
              { text: 'Tất cả hồ sơ', value: 'ALL' },
              { text: 'Còn nợ học phí', value: 'DEBT' },
              { text: 'Đã đóng đủ', value: 'PAID' },
            ]"
            text-by="text"
            value-by="value"
          />
        </div>
      </div>

      <!-- Bảng tổng hợp công nợ theo đăng ký lộ trình -->
      <VaDataTable
        :items="filteredRecords"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu đăng ký học phí"
      >
        <template #cell(stt)="{ rowIndex }">
          {{ rowIndex + 1 }}
        </template>

        <template #cell(tong_hoc_phi)="{ rowData }">
          {{ formatCurrency(rowData.tong_hoc_phi) }}
        </template>

        <template #cell(da_dong)="{ rowData }">
          <span class="text-success font-semibold">{{ formatCurrency(rowData.da_dong || 0) }}</span>
        </template>

        <template #cell(con_no)="{ rowData }">
          <span :class="calcDebt(rowData) > 0 ? 'text-danger font-bold' : 'text-secondary'">
            {{ formatCurrency(calcDebt(rowData)) }}
          </span>
        </template>

        <template #cell(trang_thai_phi)="{ rowData }">
          <VaBadge
            :text="calcDebt(rowData) <= 0 ? 'Đã hoàn thành' : 'Còn công nợ'"
            :color="calcDebt(rowData) <= 0 ? 'success' : 'warning'"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton
            v-if="calcDebt(rowData) > 0"
            preset="plain"
            icon="add_card"
            color="success"
            title="Thu học phí"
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

  <!-- Modal Lập phiếu thu / Bút toán điều chỉnh -->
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
        :text-by="(item: any) => `${item.ma_hoc_vien} - ${item.ho_ten} (${item.ten_khoa_hoc})`"
        value-by="id"
        placeholder="Chọn học viên cần thu phí"
      />

      <VaSelect
        v-model="payForm.loai_giao_dich"
        label="Loại giao dịch *"
        :options="['Thu học phí', 'Hoàn học phí', 'Điều chỉnh giảm']"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput
          v-model.number="payForm.so_tien"
          type="number"
          label="Số tiền (VNĐ) *"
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
        placeholder="VD: Chuyển khoản Vietcombank đợt 1"
      />
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showPayModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handlePaySubmit">Xác nhận thu tiền</VaButton>
    </template>
  </VaModal>

  <!-- Modal Lịch sử biên lai (Chỉ xem, không cho xóa/sửa trực tiếp) -->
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
        {{ new Date(rowData.ngay_giao_dich).toLocaleString('vi-VN') }}
      </template>
    </VaDataTable>

    <template #footer>
      <VaButton @click="showHistoryModal = false">Đóng</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../../services/api'

const { init: notify } = useToast()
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
  dang_ky_lo_trinh_id: null as number | null,
  loai_giao_dich: 'Thu học phí',
  so_tien: 0,
  so_bien_lai: '',
  ghi_chu: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_hoc_vien', label: 'Mã HV', sortable: true },
  { key: 'ho_ten', label: 'Học viên', sortable: true },
  { key: 'ten_khoa_hoc', label: 'Khóa bắt đầu', sortable: true },
  { key: 'tong_hoc_phi', label: 'Tổng học phí', sortable: true },
  { key: 'da_dong', label: 'Đã đóng', sortable: true },
  { key: 'con_no', label: 'Còn nợ', sortable: true },
  { key: 'trang_thai_phi', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác', width: '110px' },
]

const historyColumns = [
  { key: 'so_bien_lai', label: 'Số biên lai' },
  { key: 'loai_giao_dich', label: 'Loại giao dịch' },
  { key: 'so_tien', label: 'Số tiền' },
  { key: 'ngay_giao_dich', label: 'Thời gian' },
  { key: 'ten_thu_ngan', label: 'Nhân viên thu' },
  { key: 'ghi_chu', label: 'Ghi chú' },
]

const formatCurrency = (val: number | string) => {
  return `${Number(val || 0).toLocaleString('vi-VN')} VNĐ`
}

const calcDebt = (row: any) => {
  const debt = Number(row.tong_hoc_phi || 0) - Number(row.da_dong || 0)
  return debt > 0 ? debt : 0
}

const filteredRecords = computed(() => {
  return records.value.filter((r) => {
    const q = search.value.toLowerCase().trim()
    const matchText =
      !q || r.ho_ten?.toLowerCase().includes(q) || r.ma_hoc_vien?.toLowerCase().includes(q)
    const debt = calcDebt(r)
    const matchDebt =
      debtFilter.value === 'ALL' ||
      (debtFilter.value === 'DEBT' && debt > 0) ||
      (debtFilter.value === 'PAID' && debt <= 0)
    return matchText && matchDebt
  })
})

const fetchFeeRecords = async () => {
  loading.value = true
  try {
    const res: any = await api.get('/fees')
    records.value = res.data || res
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi tải dữ liệu học phí', color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openPaymentModal = (row: any | null) => {
  payForm.dang_ky_lo_trinh_id = row ? row.id : null
  payForm.loai_giao_dich = 'Thu học phí'
  payForm.so_tien = row ? calcDebt(row) : 0
  payForm.so_bien_lai = `BL-${Date.now().toString().slice(-6)}`
  payForm.ghi_chu = ''
  showPayModal.value = true
}

const handlePaySubmit = async () => {
  if (!payForm.dang_ky_lo_trinh_id || payForm.so_tien <= 0) {
    return notify({ message: 'Vui lòng chọn học viên và nhập số tiền hợp lệ', color: 'warning' })
  }

  submitting.value = true
  try {
    await api.post('/fees/transactions', {
      dang_ky_lo_trinh_id: Number(payForm.dang_ky_lo_trinh_id),
      loai_giao_dich: payForm.loai_giao_dich,
      so_tien: Number(payForm.so_tien),
      so_bien_lai: payForm.so_bien_lai?.trim() || null,
      ghi_chu: payForm.ghi_chu?.trim() || null,
    })
    notify({ message: 'Ghi nhận giao dịch học phí thành công', color: 'success' })
    showPayModal.value = false
    fetchFeeRecords()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lỗi lưu giao dịch', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

const openHistoryModal = async (row: any) => {
  currentRecord.value = row
  showHistoryModal.value = true
  loadingHistory.value = true
  try {
    const res: any = await api.get(`/fees/transactions/${row.id}`)
    transactions.value = res.data || res
  } catch (err: any) {
    notify({ message: 'Không tải được lịch sử giao dịch', color: 'danger' })
  } finally {
    loadingHistory.value = false
  }
}

onMounted(fetchFeeRecords)
</script>