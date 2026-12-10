<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold">Lớp phụ trách, Điểm danh & Đánh giá cuối khóa</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Xem lịch dạy, điểm danh từng buổi học và chấm điểm 2 hoặc 4 kỹ năng cuối khóa
      </p>
    </div>

    <div class="grid lg:grid-cols-3 gap-5">
      <VaCard class="lg:col-span-1">
        <VaCardTitle>Lớp đang phụ trách</VaCardTitle>
        <VaCardContent class="space-y-2">
          <VaInnerLoading :loading="loadingClasses">
            <div v-if="classes.length === 0" class="text-sm text-[var(--va-secondary)]">
              Bạn chưa được phân công lớp học nào.
            </div>
            <div
              v-for="cls in classes"
              :key="cls.MaLop"
              class="p-3 rounded-lg border cursor-pointer transition-colors"
              :class="
                selectedClassId === cls.MaLop
                  ? 'border-primary bg-blue-50 dark:bg-blue-950/30'
                  : 'border-[var(--va-background-border)] hover:bg-[var(--va-background-element)]'
              "
              @click="selectClass(cls.MaLop)"
            >
              <div class="flex justify-between items-start gap-2">
                <div class="font-bold text-sm">{{ cls.TenLop }}</div>
                <VaBadge
                  :text="cls.LaGiangVienChinh ? 'GV Chính' : 'Dạy thay'"
                  :color="cls.LaGiangVienChinh ? 'primary' : 'info'"
                />
              </div>
              <div class="text-xs text-[var(--va-secondary)] mt-1">{{ cls.TenKhoaHoc }} • {{ cls.TenPhong }}</div>
              <div class="text-xs text-[var(--va-secondary)] mt-0.5">{{ cls.LichHocTuan }}</div>
              <div class="text-xs font-semibold mt-1">Sĩ số: {{ cls.SiSoHienTai }} / {{ cls.SiSoToiDa }}</div>
            </div>
          </VaInnerLoading>
        </VaCardContent>
      </VaCard>

      <VaCard class="lg:col-span-2">
        <VaCardContent>
          <VaInnerLoading :loading="loadingDetail">
            <div v-if="!classDetail" class="py-12 text-center text-[var(--va-secondary)]">
              Chọn một lớp bên trái để xem lịch dạy, điểm danh và chấm điểm cuối khóa.
            </div>
            <div v-else class="space-y-4">
              <div
                class="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-[var(--va-background-border)]"
              >
                <div>
                  <h2 class="text-xl font-bold">{{ classDetail.LopHoc.TenLop }}</h2>
                  <div class="text-xs text-[var(--va-secondary)]">
                    {{ classDetail.LopHoc.TenKhoaHoc }} • {{ classDetail.LopHoc.TenPhong }} •
                    {{ classDetail.LopHoc.LichHocTuan }}
                  </div>
                </div>
              </div>

              <VaTabs v-model="activeTab">
                <template #tabs>
                  <VaTab name="schedules">Lịch dạy & Điểm danh</VaTab>
                  <VaTab name="students">Học viên ({{ classDetail.HocVien.length }})</VaTab>
                  <VaTab v-if="classDetail.LopHoc.LaGiangVienChinh" name="grades">Đánh giá cuối khóa</VaTab>
                </template>
              </VaTabs>

              <div v-if="activeTab === 'schedules'">
                <VaDataTable :items="classDetail.LichHoc" :columns="schedColumns">
                  <template #cell(BuoiThu)="{ rowData }">Buổi {{ rowData.BuoiThu }}</template>
                  <template #cell(NgayHoc)="{ rowData }">{{ formatDate(rowData.NgayHoc) }}</template>
                  <template #cell(Gio)="{ rowData }">{{ rowData.GioBatDau }} - {{ rowData.GioKetThuc }}</template>
                  <template #cell(LoaiBuoi)="{ rowData }">
                    <VaBadge
                      :text="rowData.LoaiBuoi === 'BAO_NGHI' ? 'Báo nghỉ (Khóa)' : rowData.LoaiBuoi"
                      :color="
                        rowData.LoaiBuoi === 'BAO_NGHI'
                          ? 'danger'
                          : rowData.LoaiBuoi === 'BINH_THUONG'
                            ? 'success'
                            : 'info'
                      "
                    />
                  </template>
                  <template #cell(actions)="{ rowData }">
                    <VaButton
                      v-if="rowData.CoTheDiemDanh"
                      size="small"
                      color="primary"
                      icon="fact_check"
                      @click="openAttendanceModal(rowData)"
                    >
                      Điểm danh
                    </VaButton>
                    <span v-else class="text-xs text-[var(--va-secondary)]">
                      {{ rowData.LoaiBuoi === 'BAO_NGHI' ? 'Đã khóa' : 'GV khác dạy' }}
                    </span>
                  </template>
                </VaDataTable>
              </div>

              <div v-else-if="activeTab === 'students'">
                <VaDataTable
                  :items="classDetail.HocVien"
                  :columns="studentColumns"
                  no-data-html="Lớp chưa có học viên"
                />
              </div>

              <div v-else class="space-y-4">
                <div
                  class="flex flex-wrap items-center justify-between gap-3 bg-[var(--va-background-element)] p-3 rounded-lg"
                >
                  <div>
                    <div class="text-xs font-semibold uppercase text-[var(--va-primary)] mb-1">
                      Chế độ nhập điểm cuối khóa
                    </div>
                    <div class="flex flex-wrap gap-4">
                      <VaRadio v-model="gradeSkillMode" option="4_KY_NANG" label="4 kỹ năng (Nghe, Nói, Đọc, Viết)" />
                      <VaRadio v-model="gradeSkillMode" option="2_KY_NANG" label="2 kỹ năng (Nghe, Đọc)" />
                    </div>
                  </div>
                  <VaButton color="success" icon="save" :loading="savingGrades" @click="saveGrades">
                    Lưu toàn bộ kết quả
                  </VaButton>
                </div>

                <div v-if="gradeList.length === 0" class="text-sm text-[var(--va-secondary)]">
                  Chưa có học viên nào để chấm điểm.
                </div>

                <div
                  v-for="g in gradeList"
                  :key="g.MaGhiDanh"
                  class="p-3 rounded-lg border border-[var(--va-background-border)] space-y-3"
                >
                  <div class="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <span class="font-bold">{{ g.HoTen }}</span>
                      <span class="text-xs text-[var(--va-secondary)] ml-2">({{ g.MaHocVien }})</span>
                    </div>
                    <VaSelect
                      v-model="g.KetQua"
                      :options="[
                        { value: 'CHUA_XET', text: 'Chưa xét' },
                        { value: 'DAT', text: 'Đạt (DAT)' },
                        { value: 'CHUA_DAT', text: 'Chưa đạt (CHUA_DAT)' },
                      ]"
                      value-by="value"
                      text-by="text"
                      class="w-48"
                    />
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <VaInput v-model.number="g.DiemNghe" type="number" step="0.5" min="0" max="990" label="Nghe *" />
                    <VaInput
                      v-model.number="g.DiemNoi"
                      type="number"
                      step="0.5"
                      min="0"
                      max="990"
                      label="Nói"
                      :disabled="gradeSkillMode === '2_KY_NANG'"
                    />
                    <VaInput v-model.number="g.DiemDoc" type="number" step="0.5" min="0" max="990" label="Đọc *" />
                    <VaInput
                      v-model.number="g.DiemViet"
                      type="number"
                      step="0.5"
                      min="0"
                      max="990"
                      label="Viết"
                      :disabled="gradeSkillMode === '2_KY_NANG'"
                    />
                  </div>
                  <VaInput v-model="g.NhanXet" label="Nhận xét cuối khóa" placeholder="Nhận xét quá trình học..." />
                </div>
              </div>
            </div>
          </VaInnerLoading>
        </VaCardContent>
      </VaCard>
    </div>

    <VaModal v-model="showAttendanceModal" title="Điểm danh buổi học" hide-default-actions size="large">
      <VaInnerLoading :loading="loadingAtt">
        <div v-if="attendanceData" class="space-y-4">
          <div class="text-sm bg-[var(--va-background-element)] p-3 rounded">
            Lớp: <strong>{{ attendanceData.BuoiHoc.TenLop }}</strong> — Buổi {{ attendanceData.BuoiHoc.BuoiThu }} ({{
              formatDate(attendanceData.BuoiHoc.NgayHoc)
            }})
          </div>

          <div
            v-for="item in attendanceData.DanhSach"
            :key="item.MaGhiDanh"
            class="grid sm:grid-cols-12 gap-2 items-center border-b border-[var(--va-background-border)] pb-2"
          >
            <div class="sm:col-span-4">
              <div class="font-semibold text-sm">{{ item.HoTen }}</div>
              <div class="text-xs text-[var(--va-secondary)]">{{ item.MaHocVien }}</div>
            </div>
            <div class="sm:col-span-4">
              <VaSelect
                v-model="item.TrangThai"
                :options="[
                  { value: 'CO_MAT', text: 'Có mặt' },
                  { value: 'DI_TRE', text: 'Đi trễ' },
                  { value: 'VANG_CO_PHEP', text: 'Vắng có phép' },
                  { value: 'VANG_KHONG_PHEP', text: 'Vắng không phép' },
                ]"
                value-by="value"
                text-by="text"
              />
            </div>
            <div class="sm:col-span-4">
              <VaInput v-model="item.GhiChu" placeholder="Ghi chú..." />
            </div>
          </div>

          <div class="flex justify-end gap-2">
            <VaButton preset="secondary" @click="showAttendanceModal = false">Hủy</VaButton>
            <VaButton color="primary" :loading="savingAtt" @click="saveAttendance">Lưu điểm danh</VaButton>
          </div>
        </div>
      </VaInnerLoading>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()

const classes = ref<any[]>([])
const loadingClasses = ref(false)
const selectedClassId = ref('')
const loadingDetail = ref(false)
const classDetail = ref<any>(null)
const activeTab = ref('schedules')

const schedColumns = [
  { key: 'BuoiThu', label: 'Buổi' },
  { key: 'NgayHoc', label: 'Ngày' },
  { key: 'Gio', label: 'Giờ' },
  { key: 'TenPhong', label: 'Phòng' },
  { key: 'LoaiBuoi', label: 'Trạng thái' },
  { key: 'actions', label: 'Điểm danh' },
]

const studentColumns = [
  { key: 'MaHocVien', label: 'Mã HV' },
  { key: 'HoTen', label: 'Họ và tên' },
  { key: 'SoDienThoai', label: 'Số điện thoại' },
  { key: 'TrangThai', label: 'Trạng thái' },
]

const showAttendanceModal = ref(false)
const loadingAtt = ref(false)
const savingAtt = ref(false)
const attendanceData = ref<any>(null)

const gradeList = ref<any[]>([])
const gradeSkillMode = ref<'4_KY_NANG' | '2_KY_NANG'>('4_KY_NANG')
const savingGrades = ref(false)

watch(gradeSkillMode, (mode) => {
  if (mode === '2_KY_NANG') {
    gradeList.value.forEach((g) => {
      g.DiemNoi = null
      g.DiemViet = null
    })
  } else {
    gradeList.value.forEach((g) => {
      g.DiemNoi = g.DiemNoi ?? 0
      g.DiemViet = g.DiemViet ?? 0
    })
  }
})

const fetchClasses = async () => {
  loadingClasses.value = true
  try {
    const res = await api.get('/instructor/classes')
    classes.value = res.data || []
    if (classes.value.length > 0 && !selectedClassId.value) {
      await selectClass(classes.value[0].MaLop)
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingClasses.value = false
  }
}

const selectClass = async (maLop: string) => {
  selectedClassId.value = maLop
  loadingDetail.value = true
  try {
    const res = await api.get(`/instructor/classes/${maLop}`)
    classDetail.value = res.data
    if (res.data?.LopHoc?.LaGiangVienChinh) {
      const gRes = await api.get(`/instructor/classes/${maLop}/grades`)
      gradeList.value = gRes.data?.DanhSach || []
      const isTwoSkill =
        res.data.LopHoc.MaLoTrinh?.includes('TOEIC') ||
        (gradeList.value.length > 0 &&
          gradeList.value.some((g: any) => g.DiemNghe !== null && g.DiemNoi === null && g.DiemViet === null))
      gradeSkillMode.value = isTwoSkill ? '2_KY_NANG' : '4_KY_NANG'
    } else {
      gradeList.value = []
      if (activeTab.value === 'grades') activeTab.value = 'schedules'
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingDetail.value = false
  }
}

const openAttendanceModal = async (session: any) => {
  showAttendanceModal.value = true
  loadingAtt.value = true
  attendanceData.value = null
  try {
    const res = await api.get(`/instructor/schedules/${session.MaLichHoc}/attendance`)
    attendanceData.value = res.data
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
    showAttendanceModal.value = false
  } finally {
    loadingAtt.value = false
  }
}

const saveAttendance = async () => {
  if (!attendanceData.value) return
  savingAtt.value = true
  try {
    const res = await api.post(`/instructor/schedules/${attendanceData.value.BuoiHoc.MaLichHoc}/attendance`, {
      DanhSach: attendanceData.value.DanhSach,
    })
    notify({ message: res.message, color: 'success' })
    showAttendanceModal.value = false
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    savingAtt.value = false
  }
}

const saveGrades = async () => {
  savingGrades.value = true
  try {
    const payload = gradeList.value.map((g) => ({
      ...g,
      DiemNoi: gradeSkillMode.value === '2_KY_NANG' ? null : g.DiemNoi,
      DiemViet: gradeSkillMode.value === '2_KY_NANG' ? null : g.DiemViet,
    }))
    const res = await api.post(`/instructor/classes/${selectedClassId.value}/grades`, { DanhSach: payload })
    notify({ message: res.message, color: 'success' })
    await selectClass(selectedClassId.value)
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    savingGrades.value = false
  }
}

onMounted(fetchClasses)
</script>
