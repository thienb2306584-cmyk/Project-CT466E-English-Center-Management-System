<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold">Quản lý Lộ trình & Khóa học</h1>
      <p class="text-sm text-[var(--va-secondary)]">Thiết lập các chương trình đào tạo và cấu trúc cấp độ khóa học</p>
    </div>

    <VaTabs v-model="activeTab">
      <template #tabs>
        <VaTab name="roadmaps">Lộ trình đào tạo </VaTab>
        <VaTab name="courses">Danh mục khóa học </VaTab>
      </template>
    </VaTabs>

    <VaCard v-if="activeTab === 'roadmaps'">
      <VaCardContent class="space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <VaInput v-model="rmSearch" placeholder="Tìm lộ trình..." clearable class="w-full sm:w-72" />
          <VaButton color="primary" icon="add" @click="openRmCreate">Thêm lộ trình</VaButton>
        </div>

        <VaDataTable :items="roadmaps" :columns="rmColumns" :loading="loading" no-data-html="Chưa có lộ trình">
          <template #cell(TenLoTrinh)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenLoTrinh }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaLoTrinh }}</div>
          </template>
          <template #cell(TongHocPhiLoTrinh)="{ rowData }">
            {{ formatCurrency(rowData.TongHocPhiLoTrinh) }}
          </template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="rowData.TrangThai === 'DANG_MO' ? 'Đang mở' : 'Ngừng mở'"
              :color="rowData.TrangThai === 'DANG_MO' ? 'success' : 'warning'"
            />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex gap-2">
              <VaButton
                size="small"
                preset="secondary"
                icon="visibility"
                @click="filterCourseByRoadmap(rowData.MaLoTrinh)"
              />
              <VaButton size="small" preset="secondary" icon="edit" @click="openRmEdit(rowData)" />
              <VaButton
                size="small"
                preset="secondary"
                color="danger"
                icon="delete"
                @click="openDelete('roadmap', rowData)"
              />
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaCard v-else>
      <VaCardContent class="space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <div class="flex flex-wrap gap-3">
            <VaSelect
              v-model="selectedRoadmapId"
              :options="roadmapSelectOptions"
              value-by="value"
              text-by="text"
              label="Lọc theo lộ trình"
              clearable
              class="w-64"
            />
            <VaInput
              v-model="courseSearch"
              label="Tìm khóa học"
              placeholder="Mã hoặc tên khóa..."
              clearable
              class="w-64"
            />
          </div>
          <div class="flex items-end">
            <VaButton color="primary" icon="add" @click="openCourseCreate">Thêm khóa học</VaButton>
          </div>
        </div>

        <VaDataTable :items="courses" :columns="courseColumns" :loading="loading" no-data-html="Chưa có khóa học">
          <template #cell(TenKhoaHoc)="{ rowData }">
            <div class="font-semibold">{{ rowData.TenKhoaHoc }}</div>
            <div class="text-xs text-[var(--va-secondary)]">{{ rowData.MaKhoaHoc }} • {{ rowData.TenLoTrinh }}</div>
          </template>
          <template #cell(HocPhi)="{ rowData }">{{ formatCurrency(rowData.HocPhi) }}</template>
          <template #cell(TrangThai)="{ rowData }">
            <VaBadge
              :text="rowData.TrangThai === 'DANG_MO' ? 'Đang mở' : 'Ngừng mở'"
              :color="rowData.TrangThai === 'DANG_MO' ? 'success' : 'warning'"
            />
          </template>
          <template #cell(actions)="{ rowData }">
            <div class="flex gap-2">
              <VaButton size="small" preset="secondary" icon="edit" @click="openCourseEdit(rowData)" />
              <VaButton
                size="small"
                preset="secondary"
                color="danger"
                icon="delete"
                @click="openDelete('course', rowData)"
              />
            </div>
          </template>
        </VaDataTable>
      </VaCardContent>
    </VaCard>

    <VaModal v-model="showRmModal" :title="rmEdit ? 'Cập nhật lộ trình' : 'Thêm lộ trình mới'" hide-default-actions>
      <form class="space-y-3" @submit.prevent="submitRm">
        <VaInput
          v-model="rmForm.MaLoTrinh"
          label="Mã lộ trình (để trống để tự sinh)"
          placeholder="VD: LT_IELTS"
          :disabled="rmEdit"
        />
        <VaInput v-model="rmForm.TenLoTrinh" label="Tên lộ trình *" required />
        <VaTextarea v-model="rmForm.MoTa" label="Mô tả mục tiêu đầu ra" />
        <VaSelect
          v-if="rmEdit"
          v-model="rmForm.TrangThai"
          :options="[
            { value: 'DANG_MO', text: 'Đang mở' },
            { value: 'NGUNG_MO', text: 'Ngừng mở' },
          ]"
          value-by="value"
          text-by="text"
          label="Trạng thái"
        />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showRmModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu</VaButton>
        </div>
      </form>
    </VaModal>

    <VaModal
      v-model="showCourseModal"
      :title="courseEdit ? 'Cập nhật khóa học' : 'Thêm khóa học mới'"
      hide-default-actions
    >
      <form class="space-y-3" @submit.prevent="submitCourse">
        <div class="grid sm:grid-cols-2 gap-3">
          <VaSelect
            v-model="courseForm.MaLoTrinh"
            :options="roadmapSelectOptions"
            value-by="value"
            text-by="text"
            label="Lộ trình *"
            :disabled="courseEdit"
          />
          <VaInput
            v-model="courseForm.MaKhoaHoc"
            label="Mã khóa học (để trống để tự sinh)"
            placeholder="VD: IELTS_FOUNDATION"
            :disabled="courseEdit"
          />
        </div>
        <VaInput v-model="courseForm.TenKhoaHoc" label="Tên khóa học *" required />
        <div class="grid sm:grid-cols-2 gap-3">
          <VaInput v-model.number="courseForm.ThuTu" type="number" min="1" label="Thứ tự cấp độ *" required />
          <VaInput
            v-model.number="courseForm.DiemDauVaoToiThieu"
            type="number"
            step="0.5"
            min="0"
            label="Điểm đầu vào tối thiểu *"
            required
          />
          <VaInput v-model.number="courseForm.TongSoBuoi" type="number" min="1" label="Tổng số buổi *" required />
          <VaInput
            v-model.number="courseForm.SoBuoiTrongTuan"
            type="number"
            min="1"
            max="7"
            label="Số buổi / tuần *"
            required
          />
          <VaInput
            v-model.number="courseForm.HocPhi"
            type="number"
            min="0"
            step="10000"
            label="Học phí niêm yết (VNĐ) *"
            required
          />
          <VaSelect
            v-if="courseEdit"
            v-model="courseForm.TrangThai"
            :options="[
              { value: 'DANG_MO', text: 'Đang mở' },
              { value: 'NGUNG_MO', text: 'Ngừng mở' },
            ]"
            value-by="value"
            text-by="text"
            label="Trạng thái"
          />
        </div>
        <VaTextarea v-model="courseForm.MoTa" label="Mô tả nội dung khóa học" />
        <div class="flex justify-end gap-2 pt-2">
          <VaButton preset="secondary" @click="showCourseModal = false">Hủy</VaButton>
          <VaButton type="submit" :loading="saving">Lưu</VaButton>
        </div>
      </form>
    </VaModal>

    <VaModal v-model="showDeleteModal" title="Xác nhận xóa mềm" hide-default-actions size="small">
      <div class="space-y-3">
        <p class="text-sm">Nhập lý do để lưu vết nhật ký hệ thống trước khi xóa mềm.</p>
        <VaTextarea v-model="deleteReason" label="Lý do xóa *" required />
        <div class="flex justify-end gap-2">
          <VaButton preset="secondary" @click="showDeleteModal = false">Hủy</VaButton>
          <VaButton color="danger" :loading="saving" @click="confirmDelete">Xác nhận xóa</VaButton>
        </div>
      </div>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatCurrency, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const activeTab = ref('roadmaps')
const loading = ref(false)
const saving = ref(false)

const roadmaps = ref<any[]>([])
const rmSearch = ref('')
const showRmModal = ref(false)
const rmEdit = ref(false)
const rmForm = ref({ MaLoTrinh: '', TenLoTrinh: '', MoTa: '', TrangThai: 'DANG_MO' })

const courses = ref<any[]>([])
const selectedRoadmapId = ref('')
const courseSearch = ref('')
const showCourseModal = ref(false)
const courseEdit = ref(false)
const courseForm = ref({
  MaKhoaHoc: '',
  MaLoTrinh: '',
  TenKhoaHoc: '',
  ThuTu: 1,
  DiemDauVaoToiThieu: 0,
  TongSoBuoi: 12,
  SoBuoiTrongTuan: 3,
  HocPhi: 4000000,
  MoTa: '',
  TrangThai: 'DANG_MO',
})

const showDeleteModal = ref(false)
const deleteTarget = ref<{ type: 'roadmap' | 'course'; item: any } | null>(null)
const deleteReason = ref('')

const rmColumns = [
  { key: 'TenLoTrinh', label: 'Lộ trình' },
  { key: 'MoTa', label: 'Mô tả' },
  { key: 'SoKhoaHoc', label: 'Số khóa' },
  { key: 'TongHocPhiLoTrinh', label: 'Tổng học phí' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const courseColumns = [
  { key: 'TenKhoaHoc', label: 'Khóa học / Lộ trình' },
  { key: 'ThuTu', label: 'Thứ tự' },
  { key: 'DiemDauVaoToiThieu', label: 'Đầu vào tối thiểu' },
  { key: 'TongSoBuoi', label: 'Số buổi' },
  { key: 'HocPhi', label: 'Học phí' },
  { key: 'TrangThai', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const roadmapSelectOptions = computed(() =>
  roadmaps.value.map((r) => ({ value: r.MaLoTrinh, text: `${r.TenLoTrinh} (${r.MaLoTrinh})` })),
)

const fetchRoadmaps = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/roadmaps', { params: { search: rmSearch.value } })
    roadmaps.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const fetchCourses = async () => {
  loading.value = true
  try {
    const res = await api.get('/training/courses', {
      params: { maLoTrinh: selectedRoadmapId.value, search: courseSearch.value },
    })
    courses.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const filterCourseByRoadmap = (maLoTrinh: string) => {
  selectedRoadmapId.value = maLoTrinh
  activeTab.value = 'courses'
}

const openRmCreate = () => {
  rmEdit.value = false
  rmForm.value = { MaLoTrinh: '', TenLoTrinh: '', MoTa: '', TrangThai: 'DANG_MO' }
  showRmModal.value = true
}

const openRmEdit = (r: any) => {
  rmEdit.value = true
  rmForm.value = { MaLoTrinh: r.MaLoTrinh, TenLoTrinh: r.TenLoTrinh, MoTa: r.MoTa || '', TrangThai: r.TrangThai }
  showRmModal.value = true
}

const submitRm = async () => {
  saving.value = true
  try {
    if (rmEdit.value) {
      const res = await api.put(`/training/roadmaps/${rmForm.value.MaLoTrinh}`, rmForm.value)
      notify({ message: res.message, color: 'success' })
    } else {
      const res = await api.post('/training/roadmaps', rmForm.value)
      notify({ message: res.message, color: 'success' })
    }
    showRmModal.value = false
    await fetchRoadmaps()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openCourseCreate = () => {
  courseEdit.value = false
  courseForm.value = {
    MaKhoaHoc: '',
    MaLoTrinh: selectedRoadmapId.value || roadmaps.value[0]?.MaLoTrinh || '',
    TenKhoaHoc: '',
    ThuTu: 1,
    DiemDauVaoToiThieu: 0,
    TongSoBuoi: 12,
    SoBuoiTrongTuan: 3,
    HocPhi: 4000000,
    MoTa: '',
    TrangThai: 'DANG_MO',
  }
  showCourseModal.value = true
}

const openCourseEdit = (c: any) => {
  courseEdit.value = true
  courseForm.value = { ...c, MoTa: c.MoTa || '' }
  showCourseModal.value = true
}

const submitCourse = async () => {
  saving.value = true
  try {
    if (courseEdit.value) {
      const res = await api.put(`/training/courses/${courseForm.value.MaKhoaHoc}`, courseForm.value)
      notify({ message: res.message, color: 'success' })
    } else {
      const res = await api.post('/training/courses', courseForm.value)
      notify({ message: res.message, color: 'success' })
    }
    showCourseModal.value = false
    await Promise.all([fetchCourses(), fetchRoadmaps()])
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

const openDelete = (type: 'roadmap' | 'course', item: any) => {
  deleteTarget.value = { type, item }
  deleteReason.value = ''
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  if (!deleteReason.value.trim() || !deleteTarget.value) {
    return notify({ message: 'Vui lòng nhập lý do xóa', color: 'warning' })
  }
  saving.value = true
  try {
    const url =
      deleteTarget.value.type === 'roadmap'
        ? `/training/roadmaps/${deleteTarget.value.item.MaLoTrinh}`
        : `/training/courses/${deleteTarget.value.item.MaKhoaHoc}`
    const res = await api.delete(url, { data: { LyDo: deleteReason.value.trim() } })
    notify({ message: res.message, color: 'success' })
    showDeleteModal.value = false
    await Promise.all([fetchRoadmaps(), fetchCourses()])
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    saving.value = false
  }
}

watch(rmSearch, fetchRoadmaps)
watch([selectedRoadmapId, courseSearch], fetchCourses)
onMounted(() => {
  fetchRoadmaps()
  fetchCourses()
})
</script>
