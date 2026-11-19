<template>
  <VaCard>
    <VaCardTitle class="flex flex-wrap justify-between items-center gap-4">
      <span class="text-xl font-bold">ĐIỂM DANH & KẾT QUẢ HỌC TẬP</span>
      <div style="width: 340px;">
        <VaSelect
          v-model="selectedClassId"
          :options="classes"
          :text-by="(c: any) => `${c.ten_lop} (${c.ten_khoa_hoc})`"
          value-by="id"
          placeholder="Chọn lớp học để thao tác"
        />
      </div>
    </VaCardTitle>

    <VaCardContent>
      <div v-if="!selectedClassId" class="py-8 text-center text-secondary">
        Vui lòng chọn một lớp học ở góc trên bên phải để bắt đầu điểm danh hoặc nhập điểm.
      </div>

      <template v-else>
        <VaTabs v-model="activeTab" class="mb-4">
          <template #tabs>
            <VaTab name="attendance">1. Điểm danh theo buổi học</VaTab>
            <VaTab name="grades">2. Bảng điểm cuối khóa</VaTab>
          </template>
        </VaTabs>

        <!-- TAB 1: ĐIỂM DANH BUỔI HỌC -->
        <div v-if="activeTab === 'attendance'">
          <div class="flex flex-wrap justify-between items-center gap-4 mb-4">
            <div style="width: 360px;">
              <VaSelect
                v-model="selectedSessionId"
                :options="sessions"
                :text-by="(s: any) => `Buổi ngày ${new Date(s.ngay_hoc).toLocaleDateString('vi-VN')} (${s.ca_hoc}) - ${s.trang_thai}`"
                value-by="id"
                placeholder="Chọn buổi học"
                no-options-text="Lớp này chưa có lịch buổi học"
              />
            </div>

            <VaButton
              v-if="selectedSessionId && attendanceList.length > 0"
              icon="save"
              :loading="saving"
              @click="handleSaveAttendance"
            >
              Lưu điểm danh buổi này
            </VaButton>
          </div>

          <VaDataTable
            v-if="selectedSessionId"
            :items="attendanceList"
            :columns="attendanceColumns"
            :loading="loadingData"
            no-data-html="Lớp chưa có học viên nào ghi danh"
          >
            <template #cell(stt)="{ rowIndex }">{{ rowIndex + 1 }}</template>

            <template #cell(trang_thai)="{ rowData }">
              <VaSelect
                v-model="rowData.trang_thai"
                :options="['Có mặt', 'Vắng có phép', 'Vắng không phép', 'Đi trễ']"
                style="max-width: 180px;"
              />
            </template>

            <template #cell(ghi_chu)="{ rowData }">
              <VaInput v-model="rowData.ghi_chu" placeholder="Ghi chú (nếu có)..." />
            </template>
          </VaDataTable>
        </div>

        <!-- TAB 2: KẾT QUẢ HỌC TẬP -->
        <div v-if="activeTab === 'grades'">
          <VaDataTable
            :items="gradeList"
            :columns="gradeColumns"
            :loading="loadingData"
            no-data-html="Lớp chưa có học viên nào ghi danh"
          >
            <template #cell(stt)="{ rowIndex }">{{ rowIndex + 1 }}</template>

            <template #cell(diem_nghe)="{ rowData }">
              <VaInput v-model.number="rowData.diem_nghe" type="number" step="0.5" min="0" style="width: 75px;" />
            </template>
            <template #cell(diem_noi)="{ rowData }">
              <VaInput v-model.number="rowData.diem_noi" type="number" step="0.5" min="0" style="width: 75px;" />
            </template>
            <template #cell(diem_doc)="{ rowData }">
              <VaInput v-model.number="rowData.diem_doc" type="number" step="0.5" min="0" style="width: 75px;" />
            </template>
            <template #cell(diem_viet)="{ rowData }">
              <VaInput v-model.number="rowData.diem_viet" type="number" step="0.5" min="0" style="width: 75px;" />
            </template>

            <template #cell(diem_trung_binh)="{ rowData }">
              <strong>{{ rowData.diem_trung_binh ?? '—' }}</strong>
            </template>

            <template #cell(ket_qua)="{ rowData }">
              <VaBadge
                :text="rowData.ket_qua || 'Chưa xếp loại'"
                :color="rowData.ket_qua === 'Đạt' ? 'success' : rowData.ket_qua === 'Chưa đạt' ? 'danger' : 'secondary'"
              />
            </template>

            <template #cell(actions)="{ rowData }">
              <VaButton size="small" icon="check" @click="handleSaveGrade(rowData)">Lưu</VaButton>
            </template>
          </VaDataTable>
        </div>
      </template>
    </VaCardContent>
  </VaCard>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'

const { init: notify } = useToast()

const classes = ref<any[]>([])
const selectedClassId = ref<string | null>(null)
const activeTab = ref('attendance')

const sessions = ref<any[]>([])
const selectedSessionId = ref<number | null>(null)
const attendanceList = ref<any[]>([])
const gradeList = ref<any[]>([])

const loadingData = ref(false)
const saving = ref(false)

const attendanceColumns = [
  { key: 'stt', label: 'STT', width: '60px' },
  { key: 'ma_hoc_vien', label: 'Mã HV' },
  { key: 'ten_hoc_vien', label: 'Họ và tên' },
  { key: 'trang_thai', label: 'Trạng thái điểm danh' },
  { key: 'ghi_chu', label: 'Ghi chú' },
]

const gradeColumns = [
  { key: 'stt', label: 'STT', width: '50px' },
  { key: 'ma_hoc_vien', label: 'Mã HV' },
  { key: 'ten_hoc_vien', label: 'Họ và tên' },
  { key: 'diem_nghe', label: 'Nghe' },
  { key: 'diem_noi', label: 'Nói' },
  { key: 'diem_doc', label: 'Đọc' },
  { key: 'diem_viet', label: 'Viết' },
  { key: 'diem_trung_binh', label: 'TB' },
  { key: 'ket_qua', label: 'Kết quả' },
  { key: 'actions', label: 'Thao tác', width: '90px' },
]

const fetchClasses = async () => {
  try {
    const res: any = await api.get('/classes')
    classes.value = res.data || res
  } catch (err) {
    notify({ message: 'Lỗi tải danh sách lớp học', color: 'danger' })
  }
}

watch(selectedClassId, async (newClassId) => {
  selectedSessionId.value = null
  sessions.value = []
  attendanceList.value = []
  gradeList.value = []
  if (!newClassId) return

  try {
    const resDetail: any = await api.get(`/classes/${newClassId}`)
    const data = resDetail.data || resDetail
    sessions.value = data.danh_sach_buoi_hoc || []
    if (sessions.value.length > 0) {
      selectedSessionId.value = sessions.value[0].id
    }
  } catch (err) {
    notify({ message: 'Lỗi tải danh sách buổi học của lớp', color: 'danger' })
  }

  fetchGrades(newClassId)
})

watch(selectedSessionId, async (newSessionId) => {
  if (!newSessionId) return
  loadingData.value = true
  try {
    const res: any = await api.get(`/attendance/session/${newSessionId}`)
    attendanceList.value = res.data || res
  } catch (err) {
    notify({ message: 'Lỗi tải danh sách điểm danh', color: 'danger' })
  } finally {
    loadingData.value = false
  }
})

const fetchGrades = async (classId: string) => {
  loadingData.value = true
  try {
    // Lấy đồng thời danh sách ghi danh của lớp và bảng điểm đã nhập để không sót học viên chưa có điểm
    const [enrollRes, resultRes]: any[] = await Promise.all([
      api.get('/tuyen-sinh/enroll', { params: { lop_hoc_id: classId } }),
      api.get('/results', { params: { lop_hoc_id: classId } }),
    ])

    const enrollments = (enrollRes.data || enrollRes).filter(
      (e: any) => e.trang_thai === 'Đang học' || e.trang_thai === 'Hoàn thành'
    )
    const existingResults = resultRes.data || resultRes
    const resultMap = new Map(existingResults.map((r: any) => [r.ghi_danh_id, r]))

    gradeList.value = enrollments.map((e: any) => {
      const r: any = resultMap.get(e.id) || {}
      return {
        ghi_danh_id: e.id,
        ma_hoc_vien: e.ma_hoc_vien,
        ten_hoc_vien: e.ho_ten,
        diem_nghe: r.diem_nghe ?? null,
        diem_noi: r.diem_noi ?? null,
        diem_doc: r.diem_doc ?? null,
        diem_viet: r.diem_viet ?? null,
        diem_trung_binh: r.diem_trung_binh ?? null,
        ket_qua: r.ket_qua ?? null,
      }
    })
  } catch (err) {
    notify({ message: 'Lỗi tải bảng điểm lớp học', color: 'danger' })
  } finally {
    loadingData.value = false
  }
}

const handleSaveAttendance = async () => {
  if (!selectedSessionId.value) return
  saving.value = true
  try {
    await api.post('/attendance', {
      buoi_hoc_id: selectedSessionId.value,
      danh_sach: attendanceList.value,
    })
    const currentSession = sessions.value.find((s) => s.id === selectedSessionId.value)
    if (currentSession && currentSession.trang_thai === 'Chưa diễn ra') {
      currentSession.trang_thai = 'Đã diễn ra'
    }
    notify({ message: 'Lưu điểm danh buổi học thành công', color: 'success' })
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || err.response?.data?.message || 'Lưu điểm danh thất bại', color: 'danger' })
  } finally {
    saving.value = false
  }
}

const handleSaveGrade = async (row: any) => {
  try {
    const res: any = await api.post('/results', {
      ghi_danh_id: row.ghi_danh_id,
      diem_nghe: row.diem_nghe,
      diem_noi: row.diem_noi,
      diem_doc: row.diem_doc,
      diem_viet: row.diem_viet,
    })
    const updated = res.data || res
    row.diem_trung_binh = updated.diem_trung_binh
    row.ket_qua = updated.ket_qua
    notify({ message: `Đã lưu điểm cho ${row.ten_hoc_vien}`, color: 'success' })
  } catch (err: any) {
    notify({ message: err.response?.data?.msg || err.response?.data?.message || 'Lưu điểm thất bại', color: 'danger' })
  }
}

onMounted(fetchClasses)
</script>