<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ BẢNG LƯƠNG NHÂN SỰ</span>
      <VaButton icon="calculate" @click="openModal">Lập phiếu lương tháng</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 260px;">
          <VaInput v-model="search" placeholder="Tìm theo mã NV, họ tên..." clearable />
        </div>
        <div style="width: 200px;">
          <VaInput v-model="filterMonth" type="month" label="Kỳ lương (Tháng/Năm)" clearable />
        </div>
      </div>

      <VaDataTable
        :items="filteredPayrolls"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu bảng lương"
      >
        <template #cell(stt)="{ rowIndex }">{{ rowIndex + 1 }}</template>

        <template #cell(ky_luong)="{ rowData }">
          Tháng {{ rowData.thang }}/{{ rowData.nam }}
        </template>

        <template #cell(luong_co_ban)="{ rowData }">
          {{ Number(rowData.luong_co_ban || 0).toLocaleString('vi-VN') }} đ
        </template>

        <template #cell(phu_cap)="{ rowData }">
          {{ Number(rowData.phu_cap || 0).toLocaleString('vi-VN') }} đ
        </template>

        <template #cell(khau_tru)="{ rowData }">
          {{ Number(rowData.khau_tru || 0).toLocaleString('vi-VN') }} đ
        </template>

        <template #cell(tong_thuc_lanh)="{ rowData }">
          <strong class="text-primary">
            {{ Number(rowData.tong_thuc_lanh || 0).toLocaleString('vi-VN') }} đ
          </strong>
        </template>

        <template #cell(trang_thai)="{ rowData }">
          <VaBadge
            :text="rowData.trang_thai || 'Chưa thanh toán'"
            :color="rowData.trang_thai === 'Đã thanh toán' ? 'success' : 'warning'"
          />
        </template>

        <template #cell(actions)="{ rowData }">
          <VaButton
            v-if="rowData.trang_thai !== 'Đã thanh toán'"
            size="small"
            color="success"
            icon="paid"
            @click="handleConfirmPaid(rowData)"
          >
            Chi trả
          </VaButton>
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <VaModal v-model="showModal" title="Lập bảng lương nhân sự" hide-default-actions size="medium">
    <div class="flex flex-col gap-4 my-2">
      <VaSelect
        v-model="form.nhan_vien_id"
        label="Nhân sự nhận lương *"
        :options="staffs"
        :text-by="(s: any) => `${s.ma_nhan_vien} - ${s.ho_ten} (${s.vai_tro})`"
        value-by="id"
        placeholder="Chọn nhân viên / giảng viên"
        @update:modelValue="onSelectStaff"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VaInput v-model.number="form.thang" label="Tháng *" type="number" min="1" max="12" />
        <VaInput v-model.number="form.nam" label="Năm *" type="number" />
        <VaInput v-model.number="form.luong_co_ban" label="Lương cơ bản (VNĐ)" type="number" />
        <VaInput v-model.number="form.phu_cap" label="Phụ cấp / Thưởng giảng dạy" type="number" />
        <VaInput v-model.number="form.khau_tru" label="Khấu trừ / Nghỉ phép" type="number" />
        <VaInput v-model="form.ghi_chu" label="Ghi chú" placeholder="Lương tháng..." />
      </div>

      <div class="p-3 bg-gray-100 rounded text-right">
        Tổng thực lãnh dự kiến:
        <strong class="text-lg text-primary ml-2">
          {{ calculatedTotal.toLocaleString('vi-VN') }} đ
        </strong>
      </div>
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Lưu bảng lương</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

const payrolls = ref<any[]>([])
const staffs = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const showModal = ref(false)
const search = ref('')
const filterMonth = ref('')

const now = new Date()
const form = reactive({
  nhan_vien_id: null as string | null,
  thang: now.getMonth() + 1,
  nam: now.getFullYear(),
  luong_co_ban: 0,
  phu_cap: 0,
  khau_tru: 0,
  ghi_chu: '',
})

const columns = [
  { key: 'stt', label: 'STT', width: '50px' },
  { key: 'ma_nhan_vien', label: 'Mã NV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'ky_luong', label: 'Kỳ lương' },
  { key: 'luong_co_ban', label: 'Lương CB' },
  { key: 'phu_cap', label: 'Phụ cấp' },
  { key: 'khau_tru', label: 'Khấu trừ' },
  { key: 'tong_thuc_lanh', label: 'Thực lãnh', sortable: true },
  { key: 'trang_thai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác', width: '110px' },
]

const calculatedTotal = computed(() => {
  return Math.max(
    0,
    Number(form.luong_co_ban || 0) + Number(form.phu_cap || 0) - Number(form.khau_tru || 0),
  )
})

const filteredPayrolls = computed(() => {
  return payrolls.value.filter((p) => {
    const q = search.value.toLowerCase().trim()
    const matchText =
      !q ||
      p.ho_ten?.toLowerCase().includes(q) ||
      String(p.ma_nhan_vien || p.nhan_vien_id || '').toLowerCase().includes(q)
    let matchMonth = true
    if (filterMonth.value) {
      const [y, m] = filterMonth.value.split('-').map(Number)
      matchMonth = Number(p.nam) === y && Number(p.thang) === m
    }
    return matchText && matchMonth
  })
})

const fetchData = async () => {
  loading.value = true
  try {
    const [resLuong, resNV]: any = await Promise.all([api.get('/payrolls'), api.get('/employees')])
    payrolls.value = resLuong.data || resLuong || []
    staffs.value = resNV.data || resNV || []
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải dữ liệu bảng lương',
      color: 'danger',
    })
  } finally {
    loading.value = false
  }
}

const onSelectStaff = (staffId: string | null) => {
  if (!staffId) return
  const found = staffs.value.find((s) => s.id === staffId)
  if (found) {
    form.luong_co_ban = Number(found.luong_co_ban) || 0
  }
}

const openModal = () => {
  form.nhan_vien_id = null
  form.thang = now.getMonth() + 1
  form.nam = now.getFullYear()
  form.luong_co_ban = 0
  form.phu_cap = 0
  form.khau_tru = 0
  form.ghi_chu = ''
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.nhan_vien_id) {
    return notify({ message: 'Vui lòng chọn nhân sự', color: 'warning' })
  }
  submitting.value = true
  try {
    await api.post('/payrolls', {
      ...form,
      tong_thuc_lanh: calculatedTotal.value,
    })
    notify({ message: 'Tạo bảng lương thành công', color: 'success' })
    showModal.value = false
    await fetchData()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Tạo bảng lương thất bại',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

const handleConfirmPaid = async (row: any) => {
  if (!confirm(`Xác nhận đã chi trả lương tháng ${row.thang}/${row.nam} cho ${row.ho_ten}?`)) return
  try {
    await api.put(`/payrolls/${row.id}`)
    notify({ message: 'Đã xác nhận chi trả lương', color: 'success' })
    await fetchData()
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi xác nhận chi trả',
      color: 'danger',
    })
  }
}

onMounted(fetchData)
</script>