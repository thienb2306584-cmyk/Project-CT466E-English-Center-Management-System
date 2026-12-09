<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-2xl font-bold">Quản lý cấu hình hệ thống</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Điều chỉnh tham số vận hành động kèm lý do lưu vết nhật ký
      </p>
    </div>

    <VaCard>
      <VaCardContent>
        <VaDataTable :items="configs" :columns="columns" :loading="loading">
          <template #cell(MaCauHinh)="{ rowData }">
            <div class="font-mono font-bold text-primary">{{ rowData.MaCauHinh }}</div>
          </template>
          <template #cell(GiaTri)="{ rowData }">
            <VaBadge :text="rowData.GiaTri" color="info" />
          </template>
          <template #cell(NgayCapNhat)="{ rowData }">
            {{ formatDateTime(rowData.NgayCapNhat) }}
          </template>
          <template #cell(actions)="{ rowData }">
            <VaButton size="small" preset="secondary" icon="edit" @click="openEdit(rowData)">Điều chỉnh</VaButton>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal v-model="showModal" title="Điều chỉnh tham số cấu hình" hide-default-actions size="small">
      <form class="space-y-3" @submit.prevent="submitUpdate">
        <div class="text-sm bg-[var(--va-background-element)] p-3 rounded">
          <div class="font-mono font-bold text-primary">{{ selectedCfg?.MaCauHinh }}</div>
          <div class="text-xs text-[var(--va-secondary)] mt-1">{{ selectedCfg?.MoTa }}</div>
        </div>
        <VaInput v-model="form.GiaTri" label="Giá trị mới *" required />
        <VaTextarea v-model="form.LyDo" label="Lý do điều chỉnh *" placeholder="Nhập lý do bắt buộc..." required />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu cấu hình</VaButton>
        </div>
      </form>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()

const configs = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const selectedCfg = ref<any>(null)
const form = ref({ GiaTri: '', LyDo: '' })

const columns = [
  { key: 'MaCauHinh', label: 'Mã tham số' },
  { key: 'GiaTri', label: 'Giá trị hiện tại' },
  { key: 'MoTa', label: 'Mô tả quy tắc' },
  { key: 'NgayCapNhat', label: 'Cập nhật gần nhất' },
  { key: 'actions', label: 'Thao tác' },
]

const fetchConfigs = async () => {
  loading.value = true
  try {
    const res = await api.get('/hr/configs')
    configs.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const openEdit = (row: any) => {
  selectedCfg.value = row
  form.value = { GiaTri: String(row.GiaTri), LyDo: '' }
  showModal.value = true
}

const submitUpdate = async () => {
  if (!form.value.LyDo.trim()) {
    return notify({ message: 'Vui lòng nhập lý do điều chỉnh cấu hình', color: 'warning' })
  }
  saving.value = true
  try {
    const res = await api.put(`/hr/configs/${selectedCfg.value.MaCauHinh}`, form.value)
    notify({ message: res.message, color: 'success' })
    showModal.value = false
    await fetchConfigs()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

onMounted(fetchConfigs)
</script>
