<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Hoàn học phí & Lập bút toán điều chỉnh</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Tính toán hoàn tiền các buổi chưa học cho đơn thôi học đã duyệt và lập bút toán điều chỉnh bất biến
      </p>
    </div>

    <VaTabs v-model="activeTab">
      <template #tabs>
        <VaTab name="refund">Hồ sơ chờ hoàn học phí</VaTab>
        <VaTab name="ledger">Sổ cái giao dịch & Bút toán điều chỉnh</VaTab>
      </template>
    </VaTabs>

    <VaCard v-if="activeTab === 'refund'">
      <VaCardContent>
        <VaDataTable
          :items="refundEligible"
          :columns="refundColumns"
          :loading="loading"
          no-data-html="Không có hồ sơ nào chờ hoàn học phí"
        >
          <template #cell(TenHocVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenHocVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaDon }} • {{ rowData.MaDangKy }}</div>
          </template>
          <template #cell(TongHocPhi)="{ rowData }">{{ formatCurrency(rowData.TongHocPhi) }}</template>
          <template #cell(NgayDuyet)="{ rowData }">{{ formatDate(rowData.NgayDuyet) }}</template>
          <template #cell(actions)="{ rowData }">
            <VaButton size="small" color="warning" icon="currency_exchange" @click="openRefundModal(rowData)">
              Tính & Hoàn phí
            </VaButton>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaCard v-else>
      <VaCardContent class="space-y-4">
        <div class="grid sm:grid-cols-3 gap-3">
          <VaInput v-model="txSearch" label="Tìm giao dịch" placeholder="Mã GD, số biên lai, học viên..." clearable />
          <VaSelect
            v-model="txTypeFilter"
            :options="[
              { value: '', text: 'Tất cả loại giao dịch' },
              { value: 'THU_HOC_PHI', text: 'Thu học phí' },
              { value: 'HOAN_HOC_PHI', text: 'Hoàn học phí' },
              { value: 'DIEU_CHINH', text: 'Bút toán điều chỉnh' },
            ]"
            value-by="value"
            text-by="text"
            label="Loại giao dịch"
          />
          <div class="flex items-end">
            <VaButton preset="secondary" icon="refresh" @click="fetchTransactions">Tải lại</VaButton>
          </div>
        </div>

        <VaDataTable :items="transactions" :columns="txColumns" :loading="loading" no-data-html="Chưa có giao dịch">
          <template #cell(MaGiaoDich)="{ rowData }">
            <div class="font-semibold">{{ rowData.SoBienLai }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaGiaoDich }}</div>
          </template>
          <template #cell(LoaiGiaoDich)="{ rowData }">
            <VaBadge :text="rowData.LoaiGiaoDich" :color="txColor(rowData.LoaiGiaoDich)" />
            <div v-if="rowData.MaGiaoDichGoc" class="text-[11px] text-[var(--va-secondary)] mt-0.5">
              Gốc: {{ rowData.MaGiaoDichGoc }}
            </div>
          </template>
          <template #cell(SoTien)="{ rowData }">
            <span class="font-bold">{{ formatCurrency(rowData.SoTien) }}</span>
          </template>
          <template #cell(NgayGiaoDich)="{ rowData }">{{ formatDateTime(rowData.NgayGiaoDich) }}</template>
          <template #cell(actions)="{ rowData }">
            <VaButton size="small" preset="secondary" icon="edit_note" @click="openAdjustModal(rowData)">
              Bút toán ĐC
            </VaButton>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal v-model="showRefundModal" title="Chi tiết tính toán & Hoàn trả học phí" hide-default-actions size="large">
      <VaInnerLoading :loading="loadingPreview">
        <div v-if="refundPreview" class="space-y-4">
          <div class="grid sm:grid-cols-2 gap-2 text-sm bg-[var(--va-background-element)] p-3 rounded">
            <div>
              Học viên: <strong>{{ refundPreview.TenHocVien }}</strong>
            </div>
            <div>
              Lộ trình: <strong>{{ refundPreview.TenLoTrinh }}</strong>
            </div>
            <div>
              Ngày duyệt thôi học: <strong>{{ formatDate(refundPreview.NgayDuyet) }}</strong>
            </div>
            <div>
              Tỷ lệ hoàn phí cấu hình: <strong>{{ refundPreview.TyLeHoanPhi }}%</strong>
            </div>
          </div>

          <VaDataTable :items="refundPreview.ChiTietKhoa" :columns="previewCols">
            <template #cell(DonGiaBuoi)="{ rowData }">{{ formatCurrency(rowData.DonGiaBuoi) }}</template>
            <template #cell(TienChuaHoc)="{ rowData }">
              <strong class="text-warning">{{ formatCurrency(rowData.TienChuaHoc) }}</strong>
            </template>
          </VaDataTable>

          <div
            class="flex justify-between items-center p-3 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200"
          >
            <span class="font-semibold">Tổng số tiền đề xuất hoàn trả:</span>
            <span class="text-xl font-bold text-danger">{{ formatCurrency(refundPreview.SoTienHoan) }}</span>
          </div>

          <form class="space-y-3" @submit.prevent="submitRefund">
            <div class="grid sm:grid-cols-2 gap-3">
              <VaInput v-model="refundForm.SoBienLai" label="Số biên lai chi hoàn *" required />
              <VaSelect
                v-model="refundForm.HinhThuc"
                :options="[
                  { value: 'CHUYEN_KHOAN', text: 'Chuyển khoản' },
                  { value: 'TIEN_MAT', text: 'Tiền mặt' },
                ]"
                value-by="value"
                text-by="text"
                label="Hình thức hoàn trả *"
              />
            </div>
            <VaTextarea v-model="refundForm.LyDo" label="Lý do hoàn học phí *" required />
            <div class="flex justify-end gap-2">
              <VaButton preset="secondary" @click="showRefundModal = false">Hủy</VaButton>
              <VaButton type="submit" color="warning" :loading="saving" :disabled="refundPreview.SoTienHoan <= 0">
                Xác nhận hoàn tiền
              </VaButton>
            </div>
          </form>
        </div>
      </VaInnerLoading>
    </VaModal>

    <VaModal
      v-model="showAdjustModal"
      title="Lập bút toán điều chỉnh (Sổ cái bất biến)"
      hide-default-actions
      size="small"
    >
      <form class="space-y-3" @submit.prevent="submitAdjustment">
        <div class="text-xs bg-[var(--va-background-element)] p-2.5 rounded">
          Tham chiếu giao dịch gốc: <strong>{{ adjustTarget?.MaGiaoDich }}</strong> ({{ adjustTarget?.SoBienLai }} —
          {{ formatCurrency(adjustTarget?.SoTien) }})
        </div>
        <VaInput
          v-model.number="adjustForm.SoTien"
          type="number"
          label="Số tiền điều chỉnh (VNĐ, âm hoặc dương) *"
          required
        />
        <VaInput v-model="adjustForm.SoBienLai" label="Số biên lai mới *" required />
        <VaSelect
          v-model="adjustForm.HinhThuc"
          :options="[
            { value: 'CHUYEN_KHOAN', text: 'Chuyển khoản' },
            { value: 'TIEN_MAT', text: 'Tiền mặt' },
          ]"
          value-by="value"
          text-by="text"
          label="Hình thức *"
        />
        <VaTextarea v-model="adjustForm.LyDo" label="Lý do điều chỉnh sai sót *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showAdjustModal = false">Hủy</VaButton>
          <VaButton type="submit" color="primary" :loading="saving">Lưu bút toán</VaButton>
        </div>
      </form>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatCurrency, formatDate, formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const activeTab = ref('refund')
const loading = ref(false)
const saving = ref(false)

const refundEligible = ref<any[]>([])
const transactions = ref<any[]>([])
const txSearch = ref('')
const txTypeFilter = ref('')

const showRefundModal = ref(false)
const loadingPreview = ref(false)
const refundPreview = ref<any>(null)
const refundForm = ref({ SoBienLai: '', HinhThuc: 'CHUYEN_KHOAN', LyDo: '' })

const showAdjustModal = ref(false)
const adjustTarget = ref<any>(null)
const adjustForm = ref({ SoTien: 0, SoBienLai: '', HinhThuc: 'CHUYEN_KHOAN', LyDo: '' })

const refundColumns = [
  { key: 'TenHocVien', label: 'Học viên / Mã đơn' },
  { key: 'TenLoTrinh', label: 'Lộ trình' },
  { key: 'TongHocPhi', label: 'Học phí đã đóng' },
  { key: 'NgayDuyet', label: 'Ngày duyệt đơn' },
  { key: 'actions', label: 'Thao tác' },
]

const previewCols = [
  { key: 'TenKhoaHoc', label: 'Khóa học' },
  { key: 'DonGiaBuoi', label: 'Đơn giá/buổi' },
  { key: 'SoBuoiChuaHoc', label: 'Buổi chưa học' },
  { key: 'TienChuaHoc', label: 'Thành tiền' },
  { key: 'GhiChu', label: 'Diễn giải' },
]

const txColumns = [
  { key: 'MaGiaoDich', label: 'Số biên lai / Mã GD' },
  { key: 'TenHocVien', label: 'Học viên' },
  { key: 'LoaiGiaoDich', label: 'Loại GD' },
  { key: 'SoTien', label: 'Số tiền' },
  { key: 'NgayGiaoDich', label: 'Thời gian' },
  { key: 'LyDo', label: 'Lý do' },
  { key: 'actions', label: 'Điều chỉnh' },
]

const txColor = (t: string) => (t === 'THU_HOC_PHI' ? 'success' : t === 'HOAN_HOC_PHI' ? 'danger' : 'info')

const fetchRefundEligible = async () => {
  loading.value = true
  try {
    const res = await api.get('/finance/refund-eligible')
    refundEligible.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchTransactions = async () => {
  loading.value = true
  try {
    const res = await api.get('/finance/transactions', {
      params: { search: txSearch.value, loaiGiaoDich: txTypeFilter.value },
    })
    transactions.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openRefundModal = async (row: any) => {
  showRefundModal.value = true
  loadingPreview.value = true
  refundPreview.value = null
  try {
    const res = await api.get(`/finance/refund-preview/${row.MaDangKy}`)
    refundPreview.value = res.data
    refundForm.value = {
      SoBienLai: res.data.SoBienLaiGoiY || '',
      HinhThuc: 'CHUYEN_KHOAN',
      LyDo: `Hoàn học phí theo đơn ${row.MaDon}`,
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
    showRefundModal.value = false
  } finally {
    loadingPreview.value = false
  }
}

const submitRefund = async () => {
  saving.value = true
  try {
    const res = await api.post('/finance/refund', {
      MaDangKy: refundPreview.value.MaDangKy,
      ...refundForm.value,
    })
    notify({ message: res.message, color: 'success' })
    showRefundModal.value = false
    await Promise.all([fetchRefundEligible(), fetchTransactions()])
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openAdjustModal = (row: any) => {
  adjustTarget.value = row
  adjustForm.value = {
    SoTien: 0,
    SoBienLai: `BL_DC_${Date.now().toString().slice(-6)}`,
    HinhThuc: row.HinhThuc || 'CHUYEN_KHOAN',
    LyDo: '',
  }
  showAdjustModal.value = true
}

const submitAdjustment = async () => {
  saving.value = true
  try {
    const res = await api.post('/finance/adjust', {
      MaGiaoDichGoc: adjustTarget.value.MaGiaoDich,
      ...adjustForm.value,
    })
    notify({ message: res.message, color: 'success' })
    showAdjustModal.value = false
    await fetchTransactions()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch([txSearch, txTypeFilter], fetchTransactions)
onMounted(() => {
  fetchRefundEligible()
  fetchTransactions()
})
</script>
