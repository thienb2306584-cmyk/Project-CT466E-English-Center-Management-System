<template>
  <VaCard>
    <VaCardTitle class="flex justify-between items-center">
      <span class="text-xl font-bold">QUẢN LÝ GHI DANH & XẾP LỚP</span>
      <VaButton icon="group_add" @click="openEnrollModal">Ghi danh học viên vào lớp</VaButton>
    </VaCardTitle>

    <VaCardContent>
      <div class="flex flex-wrap gap-4 mb-4">
        <div style="width: 300px;">
          <VaInput v-model="search" placeholder="Tìm theo mã HV hoặc tên học viên..." clearable />
        </div>
        <div style="width: 300px;">
          <VaSelect
            v-model="selectedClassFilter"
            :options="classes"
            text-by="ten_lop"
            value-by="id"
            placeholder="Lọc theo lớp học"
            clearable
          />
        </div>
      </div>

      <VaDataTable
        :items="filteredEnrollments"
        :columns="columns"
        :loading="loading"
        no-data-html="Chưa có dữ liệu ghi danh"
      >
        <template #cell(stt)="{ rowIndex }">
          {{ rowIndex + 1 }}
        </template>

        <template #cell(ngay_ghi_danh)="{ rowData }">
          {{ rowData.ngay_ghi_danh ? new Date(rowData.ngay_ghi_danh).toLocaleDateString('vi-VN') : '' }}
        </template>

        <template #cell(trang_thai)="{ rowData }">
          <VaBadge
            :text="rowData.trang_thai"
            :color="rowData.trang_thai === 'Đang học' ? 'success' : 'secondary'"
          />
        </template>
      </VaDataTable>
    </VaCardContent>
  </VaCard>

  <!-- Modal Ghi danh học viên vào lớp -->
  <VaModal
    v-model="showModal"
    title="Xếp học viên vào lớp học"
    hide-default-actions
    size="medium"
  >
    <div class="flex flex-col gap-4 my-2">
      <VaSelect
        v-model="form.dang_ky_lo_trinh_id"
        label="Học viên đã đóng học phí *"
        :options="paidRoadmaps"
        :text-by="(item: any) => `${item.ma_hoc_vien} - ${item.ho_ten} (${item.ten_khoa_bat_dau})`"
        value-by="id"
        placeholder="Chọn học viên đủ điều kiện xếp lớp"
        no-options-text="Không có học viên nào đã đóng học phí"
      />

      <VaSelect
        v-model="form.lop_hoc_id"
        label="Lớp học tiếp nhận *"
        :options="availableClasses"
        :text-by="(c: any) => `${c.ten_lop} - ${c.ten_khoa_hoc} (Sĩ số: ${c.si_so_hien_tai || 0}/${c.si_so_toi_da})`"
        value-by="id"
        placeholder="Chọn lớp học còn chỗ trống"
        no-options-text="Không có lớp học khả dụng"
      />
    </div>

    <template #footer>
      <VaButton preset="secondary" class="mr-2" @click="showModal = false">Hủy</VaButton>
      <VaButton :loading="submitting" @click="handleSubmit">Xác nhận ghi danh</VaButton>
    </template>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

// Đổi prefix này nếu tuyenSinh.routes.js của bạn mount ở đường dẫn khác (VD: '/tuyen-sinh' hoặc '/enrollments')
const TUYEN_SINH_BASE = '/enrollments'

const enrollments = ref<any[]>([])
const roadmaps = ref<any[]>([])
const classes = ref<any[]>([])

const loading = ref(false)
const submitting = ref(false)
const search = ref('')
const selectedClassFilter = ref<string | null>(null)
const showModal = ref(false)

const form = reactive({
  dang_ky_lo_trinh_id: null as string | null,
  lop_hoc_id: null as string | null,
})

const columns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_hoc_vien', label: 'Mã HV', sortable: true },
  { key: 'ho_ten', label: 'Họ và tên', sortable: true },
  { key: 'so_dien_thoai', label: 'Số điện thoại' },
  { key: 'ten_lop', label: 'Lớp học', sortable: true },
  { key: 'ten_khoa_hoc', label: 'Khóa học', sortable: true },
  { key: 'ngay_ghi_danh', label: 'Ngày ghi danh', sortable: true },
  { key: 'trang_thai', label: 'Trạng thái' },
]

// Chỉ cho phép xếp lớp những hồ sơ ĐÃ ĐÓNG ĐỦ HỌC PHÍ (ngay_xac_nhan_dong_du != null)
const paidRoadmaps = computed(() => {
  return roadmaps.value.filter(
    (r) => Boolean(r.ngay_xac_nhan_dong_du) && r.trang_thai === 'Đang học'
  )
})

const availableClasses = computed(() => {
  return classes.value.filter(
    (c) =>
      c.trang_thai !== 'Đã hủy' &&
      c.trang_thai !== 'Đã kết thúc' &&
      Number(c.si_so_hien_tai || 0) < Number(c.si_so_toi_da)
  )
})

const filteredEnrollments = computed(() => {
  return enrollments.value.filter((e) => {
    const q = search.value.toLowerCase().trim()
    const matchText =
      !q || e.ho_ten?.toLowerCase().includes(q) || e.ma_hoc_vien?.toLowerCase().includes(q)
    const matchClass = !selectedClassFilter.value || e.lop_hoc_id === selectedClassFilter.value
    return matchText && matchClass
  })
})

const fetchData = async () => {
  loading.value = true
  try {
    const res: any = await api.get(`${TUYEN_SINH_BASE}/enroll`)
    enrollments.value = res.data || res
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Lỗi tải danh sách ghi danh',
      color: 'danger',
    })
  } finally {
    loading.value = false
  }
}

const fetchDropdowns = async () => {
  try {
    const resDk: any = await api.get(TUYEN_SINH_BASE)
    roadmaps.value = resDk.data || resDk
  } catch (err) {
    console.warn('Lỗi tải hồ sơ đăng ký:', err)
  }

  try {
    const resClasses: any = await api.get('/classes')
    classes.value = resClasses.data || resClasses
  } catch (err) {
    console.warn('Lỗi tải danh sách lớp học:', err)
  }
}

const openEnrollModal = () => {
  form.dang_ky_lo_trinh_id = null
  form.lop_hoc_id = null
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.dang_ky_lo_trinh_id || !form.lop_hoc_id) {
    return notify({ message: 'Vui lòng chọn học viên và lớp học', color: 'warning' })
  }

  submitting.value = true
  try {
    await api.post(`${TUYEN_SINH_BASE}/enroll`, {
      dang_ky_lo_trinh_id: form.dang_ky_lo_trinh_id,
      lop_hoc_id: form.lop_hoc_id,
    })
    notify({ message: 'Ghi danh học viên vào lớp thành công', color: 'success' })
    showModal.value = false
    await fetchData()
    await fetchDropdowns() // Cập nhật lại sĩ số hiện tại của lớp
  } catch (err: any) {
    notify({
      message: err.response?.data?.msg || err.response?.data?.message || 'Ghi danh thất bại',
      color: 'danger',
    })
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await fetchDropdowns()
  await fetchData()
})
</script>