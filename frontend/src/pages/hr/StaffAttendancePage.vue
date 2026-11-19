<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ CHẤM CÔNG NHÂN SỰ</span>
      <VaButton icon="event_available" @click="openModal">Ghi nhận chấm công</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 280px;">
          <VaSelect
            v-model="selectedStaffFilter"
            :options="staffs"
            :text-by="(s: any) => `${s.ma_nhan_vien} - ${s.ho_ten}`"
            value-by="id"
            placeholder="Lọc theo nhân viên"
            clearable
          />
        </div>
        <div style="width: 200px;">
          <VaInput v-model="selectedMonth" type="month" label="Tháng chấm công" />
        </div>
      </div>

      <VaDataTable
        :items="filteredRecords"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu chấm công"
      >
        <template #cell(stt)="{ rowIndex }">{{ rowIndex + 1 }}</template>

        <template #cell(ngay_cham_cong)="{ rowData }">
          {{ rowData.ngay_cham_cong ? new Date(rowData.ngay_cham_cong).toLocaleDateString('vi-VN') : '—' }}
        </template>

        <template #cell(trang_thai)="{ rowData }">
          <VaBadge
            :text="rowData.trang_thai || 'Có mặt'"
            :color="rowData.trang_thai === 'Có mặt' ? 'success' : rowData.trang_thai === 'Đi trễ' ? 'warning' : 'danger'"
          />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <VaModal v-model="showModal" title="Chấm công nhân sự" hide-default-actions size="medium">
    <div class="flex flex-col gap-4 my-2">
      <VaSelect
        v-model="form.nhan_vien_id"
        label="Nhân viên / Giảng viên *"
        :options="staffs"
        :text-by="(s: any) => `${s.ma_nhan_vien} - ${s.ho_ten} (${s.vai_tro})`"
        value-by="id"
        placeholder="Chọn nhân sự"
      />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput v-model="form.ngay_cham_cong" label="Ngày chấm công *" type="date" />
        <VaSelect
          v-model="form.trang_thai"
          label="Trạng thái *"
          :options="['Có mặt', 'Đi trễ', 'Nghỉ có phép', 'Nghỉ không phép']"
        />
        <VaInput v-model.number="form.so_gio_lam" label="Số giờ làm / Số tiết dạy" type="number" step="0.5" />
        <VaInput v-model="form.ghi_chu" label="Ghi chú" placeholder="Ca sáng / Lớp IELTS..." />
      </div>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Lưu chấm công</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

const records = ref<any[]>([])
const staffs = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const showModal = ref(false)

const selectedStaffFilter = ref<number | null>(null)
const selectedMonth = ref(new Date().toISOString().slice(0, 7))

const form = reactive({
  nhan_vien_id: null as number | null,
  ngay_cham_cong: new Date().toISOString().slice(0, 10),
  so_gio_lam: 8,
  trang_thai: 'Có mặt',
  ghi_chu: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_nhan_vien', label: 'Mã NV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'ngay_cham_cong', label: 'Ngày', sortable: true },
  { key: 'so_gio_lam', label: 'Số giờ / tiết', sortable: true },
  { key: 'trang_thai', label: 'Trạng thái' },
  { key: 'ghi_chu', label: 'Ghi chú' },
]

const filteredRecords = computed(() => {
  return records.value.filter((r) => {
    const matchStaff = !selectedStaffFilter.value || r.nhan_vien_id === selectedStaffFilter.value
    const matchMonth =
      !selectedMonth.value || (r.ngay_cham_cong && String(r.ngay_cham_cong).startsWith(selectedMonth.value))
    return matchStaff && matchMonth
  })
})

const fetchData = async () => {
  loading.value = true
  try {
    const [resChamCong, resNhanVien]: any = await Promise.all([
      api.get('/attendance-logs'),
      api.get('/employees'),
    ])
    records.value = resChamCong.data || resChamCong
    staffs.value = resNhanVien.data || resNhanVien
  } catch (err) {
    console.warn('Lỗi tải dữ liệu chấm công:', err)
  } finally {
    loading.value = false
  }
}

const openModal = () => {
  form.nhan_vien_id = null
  form.ngay_cham_cong = new Date().toISOString().slice(0, 10)
  form.so_gio_lam = 8
  form.trang_thai = 'Có mặt'
  form.ghi_chu = ''
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.nhan_vien_id || !form.ngay_cham_cong) {
    return notify({ message: 'Vui lòng chọn nhân viên và ngày chấm công', color: 'warning' })
  }
  submitting.value = true
  try {
    await api.post('/attendance-logs', form)
    notify({ message: 'Lưu chấm công thành công', color: 'success' })
    showModal.value = false
    await fetchData()
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || 'Lưu chấm công thất bại', color: 'danger' })
  } finally {
    submitting.value = false
  }
}

onMounted(fetchData)
</script>