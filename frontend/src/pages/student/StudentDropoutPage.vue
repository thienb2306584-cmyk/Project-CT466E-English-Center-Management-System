<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Đơn xin thôi học giữa chừng</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Gửi đơn xin thôi học đến bộ phận Đào tạo phê duyệt để làm căn cứ hoàn học phí các buổi chưa học
      </p>
    </div>

    <VaCard v-if="canSubmit">
      <VaCardTitle>Lập đơn xin thôi học</VaCardTitle>
      <VaCardContent>
        <form class="space-y-3" @submit.prevent="submitDropout">
          <div class="text-sm">
            Lộ trình đang theo học: <strong>{{ currentReg?.tenlotrinh }}</strong> ({{ currentReg?.madangky }})
          </div>
          <VaTextarea v-model="reason" label="Lý do xin thôi học *" placeholder="Nhập lý do cụ thể..." required />
          <div class="flex justify-end">
            <VaButton type="submit" color="warning" :loading="submitting" icon="send">Gửi đơn thôi học</VaButton>
          </div>
        </form>
      </VaCardContent>
    </VaCard>

    <VaCard>
      <VaCardTitle>Lịch sử đơn thôi học đã gửi</VaCardTitle>
      <VaCardContent>
        <VaDataTable
          :items="requests"
          :columns="columns"
          :loading="loading"
          no-data-html="Bạn chưa nộp đơn thôi học nào"
        >
          <template #cell(NgayGui)="{ rowData }">{{ formatDate(rowData.NgayGui) }}</template>
          <template #cell(NgayDuyet)="{ rowData }">{{ formatDate(rowData.NgayDuyet) }}</template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="
                rowData.TrangThai === 'CHO_DUYET'
                  ? 'Chờ duyệt'
                  : rowData.TrangThai === 'DA_DUYET'
                    ? 'Đã duyệt'
                    : 'Từ chối'
              "
              :color="
                rowData.TrangThai === 'CHO_DUYET' ? 'warning' : rowData.TrangThai === 'DA_DUYET' ? 'success' : 'danger'
              "
            />
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const loading = ref(false)
const submitting = ref(false)
const currentReg = ref<any>(null)
const requests = ref<any[]>([])
const reason = ref('')

const columns = [
  { key: 'MaDon', label: 'Mã đơn' },
  { key: 'TenLoTrinh', label: 'Lộ trình' },
  { key: 'LyDo', label: 'Lý do' },
  { key: 'NgayGui', label: 'Ngày gửi' },
  { key: 'NgayDuyet', label: 'Ngày duyệt' },
  { key: 'TrangThai', label: 'Trạng thái' },
]

const canSubmit = computed(() => Boolean(currentReg.value) && requests.value.length === 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await api.get('/student/dropout-requests')
    currentReg.value = res.data?.DangKyHienTai || null
    requests.value = res.data?.DanhSachDon || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const submitDropout = async () => {
  if (!reason.value.trim()) return notify({ message: 'Vui lòng nhập lý do', color: 'warning' })
  submitting.value = true
  try {
    const res = await api.post('/student/dropout-requests', { LyDo: reason.value.trim() })
    notify({ message: res.message, color: 'success' })
    reason.value = ''
    await fetchData()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    submitting.value = false
  }
}

onMounted(fetchData)
</script>
