<script setup lang="ts">
import { defineVaDataTableColumns } from 'vuestic-ui'
import { ref, onMounted } from 'vue'
import api from '../../../../services/api'

const columns = defineVaDataTableColumns([
  { label: 'Mã lớp', key: 'ma_lop', sortable: true },
  { label: 'Tên lớp', key: 'ten_lop', sortable: true },
  { label: 'Lịch học', key: 'lich_hoc_tuan' },
  { label: 'Trạng thái', key: 'trang_thai', sortable: true },
])

const classes = ref<any[]>([])
const isLoading = ref(false)

onMounted(async () => {
  isLoading.value = true
  try {
    const res: any = await api.get('/classes')
    classes.value = (res.data || res || []).slice(0, 5)
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <VaCard>
    <VaCardTitle class="flex items-start justify-between">
      <h1 class="card-title text-secondary font-bold uppercase">Lớp học đang hoạt động</h1>
      <VaButton preset="primary" size="small" :to="{ name: 'classes' }">Xem tất cả lớp</VaButton>
    </VaCardTitle>
    <VaCardContent>
      <div v-if="classes.length > 0">
        <VaDataTable :items="classes" :columns="columns" :loading="isLoading">
          <template #cell(lich_hoc_tuan)="{ rowData }">
            Thứ {{ rowData.lich_hoc_tuan }} ({{ rowData.ca_hoc_mac_dinh }})
          </template>
          <template #cell(trang_thai)="{ rowData }">
            <VaBadge
              :text="rowData.trang_thai"
              :color="rowData.trang_thai === 'Đang học' ? 'success' : 'info'"
            />
          </template>
        </VaDataTable>
      </div>
      <div v-else class="p-4 flex justify-center items-center text-[var(--va-secondary)]">
        Chưa có lớp học nào
      </div>
    </VaCardContent>
  </VaCard>
</template>