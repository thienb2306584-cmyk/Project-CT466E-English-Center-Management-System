<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-2xl font-bold">Ghi nhận thu học phí toàn lộ trình</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Lập phiếu thu cho hồ sơ chờ thanh toán để kích hoạt điều kiện xếp lớp cho Đào tạo
      </p>
    </div>

    <VaCard>
      <VaCardContent class="space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <VaInput v-model="search" placeholder="Tìm mã ĐK, họ tên, SĐT..." clearable class="w-full sm:w-80" />
          <VaButton preset="secondary" icon="refresh" @click="fetchPending">Tải lại</VaButton>
        </div>

        <VaDataTable
          :items="pendingList"
          :columns="columns"
          :loading="loading"
          no-data-html="Hiện không có hồ sơ nào chờ thu học phí"
        >
          <template #cell(TenHocVien)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenHocVien }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaDangKy }} • {{ rowData.SoDienThoai }}</div>
          </template>
          <template #cell(TenLoTrinh)="{ rowData }">
            <div>{{ rowData.TenLoTrinh }}</div>
            <div class="text-xs text-[var(--va-secondary)]">Khóa bắt đầu: {{ rowData.TenKhoaBatDau }}</div>
          </template>
          <template #cell(TongHocPhi)="{ rowData }">
            <span class="font-bold text-primary">{{ formatCurrency(rowData.TongHocPhi) }}</span>
          </template>
          <template #cell(NgayDangKy)="{ rowData }">{{ formatDate(rowData.NgayDangKy) }}</template>
          <template #cell(actions)="{ rowData }">
            <VaButton size="small" color="success" icon="receipt_long" @click="openCollect(rowData)">
              Lập phiếu thu
            </VaButton>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal v-model="showModal" title="Lập phiếu thu học phí" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitCollect">
        <div class="bg-[var(--va-background-element)] p-3 rounded text-sm space-y-1">
          <div>
            Học viên: <strong>{{ selected?.TenHocVien }}</strong>
          </div>
          <div>
            Lộ trình: <strong>{{ selected?.TenLoTrinh }}</strong>
          </div>
          <div>
            Số tiền phải thu: <strong class="text-primary text-base">{{ formatCurrency(selected?.TongHocPhi) }}</strong>
          </div>
        </div>

        <VaInput v-model="form.SoBienLai" label="Số biên lai *" required />
        <VaSelect
          v-model="form.HinhThuc"
          :options="[
            { value: 'CHUYEN_KHOAN', text: 'Chuyển khoản ngân hàng' },
            { value: 'TIEN_MAT', text: 'Tiền mặt' },
          ]"
          value-by="value"
          text-by="text"
          label="Hình thức thanh toán *"
        />
        <VaTextarea v-model="form.LyDo" label="Ghi chú" placeholder="Nội dung thu học phí..." />

        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showModal = false">Hủy</VaButton>
          <VaButton type="submit" color="success" :loading="saving">Xác nhận thu tiền</VaButton>
        </div>
      </form>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatCurrency, formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const pendingList = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')

const showModal = ref(false)
const selected = ref<any>(null)
const form = ref({ SoBienLai: '', HinhThuc: 'CHUYEN_KHOAN', LyDo: '' })

const columns = [
  { key: 'TenHocVien', label: 'Học viên / Mã ĐK' },
  { key: 'TenLoTrinh', label: 'Lộ trình đăng ký' },
  { key: 'TongHocPhi', label: 'Số tiền phải thu' },
  { key: 'NgayDangKy', label: 'Ngày đăng ký' },
  { key: 'actions', label: 'Thao tác' },
]

const fetchPending = async () => {
  loading.value = true
  try {
    const res = await api.get('/finance/pending-tuitions', { params: { search: search.value } })
    pendingList.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openCollect = (row: any) => {
  selected.value = row
  form.value = {
    SoBienLai: row.SoBienLaiGoiY || '',
    HinhThuc: 'CHUYEN_KHOAN',
    LyDo: `Thu học phí trọn lộ trình ${row.TenLoTrinh}`,
  }
  showModal.value = true
}

const submitCollect = async () => {
  saving.value = true
  try {
    const res = await api.post('/finance/collect', {
      MaDangKy: selected.value.MaDangKy,
      ...form.value,
    })
    notify({ message: res.message, color: 'success' })
    showModal.value = false
    await fetchPending()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch(search, fetchPending)
onMounted(fetchPending)
</script>
