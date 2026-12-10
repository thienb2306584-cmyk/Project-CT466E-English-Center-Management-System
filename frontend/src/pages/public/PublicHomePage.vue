<template>
  <div class="min-h-screen flex flex-col bg-[var(--va-background-primary)] text-[var(--va-text-primary)]">
    <header
      class="sticky top-0 z-30 bg-[var(--va-background-secondary)] border-b border-[var(--va-background-border)] shadow-sm"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <RouterLink :to="{ name: 'public-home' }" class="flex items-center">
          <VuesticLogo :show-subtitle="true" />
        </RouterLink>

        <nav class="hidden md:flex items-center gap-6 text-sm font-semibold">
          <a href="#gioi-thieu" class="hover:text-primary transition-colors">Trang chủ</a>
          <a href="#lo-trinh" class="hover:text-primary transition-colors">Lộ trình & Khóa học</a>
          <a href="#giu-cho" class="hover:text-primary transition-colors">Đăng ký giữ chỗ</a>
        </nav>

        <div class="flex items-center gap-2">
          <VaButton v-if="isLoggedIn" color="primary" :to="{ name: 'dashboard' }" icon="dashboard"> </VaButton>
          <VaButton v-else color="primary" :to="{ name: 'login' }" icon="login"> Đăng nhập </VaButton>
        </div>
      </div>
    </header>

    <main class="flex-1">
      <section id="gioi-thieu" class="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white py-16 px-4">
        <div class="max-w-7xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span
              class="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wider mb-4"
            >
              Hệ thống đào tạo chuẩn quốc tế
            </span>
            <h1 class="text-3xl sm:text-5xl font-bold leading-tight mb-4">
              Làm chủ Tiếng Anh với lộ trình cá nhân hóa tại ECMS
            </h1>
            <p class="text-blue-100 text-base sm:text-lg mb-6 leading-relaxed">
              Kiểm tra năng lực đầu vào bài bản (4 kỹ năng IELTS hoặc 2 kỹ năng TOEIC), xếp lớp theo trình độ thực tế,
              theo dõi chuyên cần và tiến độ học tập minh bạch trên một nền tảng thống nhất.
            </p>
            <div class="flex flex-wrap gap-3">
              <VaButton color="warning" size="large" href="#giu-cho" icon="edit_calendar">
                Đăng ký giữ chỗ ngay
              </VaButton>
              <VaButton color="white" size="large" href="#lo-trinh" icon="menu_book"> Xem các lộ trình </VaButton>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="bg-white/10 backdrop-blur rounded-xl p-5 border border-white/15">
              <VaIcon name="verified" size="large" color="warning" class="mb-2" />
              <div class="text-2xl font-bold">IELTS & TOEIC</div>
              <div class="text-sm text-blue-100 mt-1">Hỗ trợ đánh giá linh hoạt cả thang 9.0 và 990</div>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-5 border border-white/15">
              <VaIcon name="groups" size="large" color="info" class="mb-2" />
              <div class="text-2xl font-bold">Sĩ số tối ưu</div>
              <div class="text-sm text-blue-100 mt-1">Lớp học tinh gọn, giảng viên theo sát từng buổi</div>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-5 border border-white/15">
              <VaIcon name="calendar_month" size="large" color="success" class="mb-2" />
              <div class="text-2xl font-bold">Lịch học rõ ràng</div>
              <div class="text-sm text-blue-100 mt-1">Tự động hóa thời khóa biểu và thông báo dạy bù</div>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-5 border border-white/15">
              <VaIcon name="shield" size="large" color="warning" class="mb-2" />
              <div class="text-2xl font-bold">Học phí minh bạch</div>
              <div class="text-sm text-blue-100 mt-1">Biên lai điện tử và chính sách hoàn phí rõ ràng</div>
            </div>
          </div>
        </div>
      </section>

      <section id="lo-trinh" class="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 class="text-2xl sm:text-3xl font-bold">Lộ trình & Khóa học đang tuyển sinh</h2>
            <p class="text-[var(--va-secondary)] mt-1">
              Chọn lộ trình phù hợp với mục tiêu của bạn và xem chi tiết học phí, số buổi, điều kiện đầu vào.
            </p>
          </div>
          <div class="w-full sm:w-72">
            <VaSelect
              v-model="selectedRoadmapFilter"
              :options="roadmapFilterOptions"
              value-by="value"
              text-by="text"
              label="Lọc theo lộ trình"
              clearable
              placeholder="Tất cả lộ trình"
            />
          </div>
        </div>

        <VaInnerLoading :loading="loadingRoadmaps">
          <VaAlert v-if="!loadingRoadmaps && filteredRoadmaps.length === 0" color="info" class="mb-6">
            Hiện chưa có khóa học đang tuyển sinh.
          </VaAlert>

          <div v-for="rm in filteredRoadmaps" :key="rm.MaLoTrinh" class="mb-10">
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-2 border-b border-[var(--va-background-border)]"
            >
              <div>
                <h3 class="text-xl font-bold text-primary">{{ rm.TenLoTrinh }}</h3>
                <p class="text-sm text-[var(--va-secondary)]">{{ rm.MoTa }}</p>
              </div>
              <VaBadge :text="`${rm.KhoaHoc.length} khóa học`" color="info" />
            </div>

            <div class="grid md:grid-cols-3 gap-5">
              <VaCard
                v-for="course in rm.KhoaHoc"
                :key="course.MaKhoaHoc"
                class="flex flex-col justify-between border border-[var(--va-background-border)]"
              >
                <VaCardTitle class="flex items-start justify-between gap-2">
                  <span>{{ course.TenKhoaHoc }}</span>
                  <VaBadge :text="`Cấp ${course.ThuTu}`" color="primary" />
                </VaCardTitle>
                <VaCardContent class="flex-1 flex flex-col justify-between">
                  <div>
                    <p class="text-sm text-[var(--va-secondary)] mb-4">
                      {{ course.MoTa || 'Chương trình đào tạo chuẩn hóa tại ECMS.' }}
                    </p>
                    <div class="space-y-2 text-sm">
                      <div class="flex justify-between">
                        <span class="text-[var(--va-secondary)]">Đầu vào tối thiểu:</span>
                        <span class="font-semibold">{{ course.DiemDauVaoToiThieu }} điểm</span>
                      </div>
                      <div class="flex justify-between">
                        <span class="text-[var(--va-secondary)]">Thời lượng:</span>
                        <span class="font-semibold"
                          >{{ course.TongSoBuoi }} buổi ({{ course.SoBuoiTrongTuan }} buổi/tuần)</span
                        >
                      </div>
                      <div class="flex justify-between">
                        <span class="text-[var(--va-secondary)]">Học phí niêm yết:</span>
                        <span class="font-bold text-primary">{{ formatCurrency(course.HocPhi) }}</span>
                      </div>
                    </div>
                  </div>
                  <div class="flex gap-2 mt-5 pt-3 border-t border-[var(--va-background-border)]">
                    <VaButton
                      preset="secondary"
                      size="small"
                      class="flex-1"
                      @click="openCourseDetail(course.MaKhoaHoc)"
                    >
                      Xem chi tiết
                    </VaButton>
                    <VaButton
                      color="primary"
                      size="small"
                      class="flex-1"
                      @click="selectCourseForReserve(course.MaKhoaHoc)"
                    >
                      Giữ chỗ
                    </VaButton>
                  </div>
                </VaCardContent>
              </VaCard>
            </div>
          </div>
        </VaInnerLoading>
      </section>

      <section
        id="giu-cho"
        class="bg-[var(--va-background-secondary)] border-t border-[var(--va-background-border)] py-14 px-4"
      >
        <div class="max-w-3xl mx-auto">
          <VaCard class="p-2 sm:p-4">
            <VaCardTitle class="text-xl font-bold">Đăng ký giữ chỗ trực tuyến & Đặt lịch kiểm tra đầu vào</VaCardTitle>
            <VaCardContent>
              <p class="text-sm text-[var(--va-secondary)] mb-6">
                Điền thông tin bên dưới để nhận mã phiếu giữ chỗ và thời hạn đến trung tâm làm bài đánh giá năng lực đầu
                vào.
              </p>

              <VaAlert v-if="reservationResult" color="success" class="mb-5">
                <div class="font-bold mb-1">Đăng ký giữ chỗ thành công!</div>
                <div>
                  Mã phiếu giữ chỗ: <strong>{{ reservationResult.MaGiuCho }}</strong>
                </div>
                <div>
                  Khóa học quan tâm: <strong>{{ reservationResult.TenKhoaHoc }}</strong>
                </div>
                <div>
                  Hạn chót đến kiểm tra đầu vào: <strong>{{ formatDate(reservationResult.HanKiemTra) }}</strong>
                </div>
              </VaAlert>

              <form class="grid sm:grid-cols-2 gap-4" @submit.prevent="submitReservation">
                <VaInput v-model="reserveForm.HoTen" label="Họ và tên *" placeholder="Ví dụ: Nguyễn Văn An" required />
                <VaInput
                  v-model="reserveForm.SoDienThoai"
                  label="Số điện thoại *"
                  placeholder="Ví dụ: 0901234567"
                  required
                />
                <VaInput v-model="reserveForm.Email" label="Email (tùy chọn)" placeholder="example@gmail.com" />
                <VaSelect
                  v-model="reserveForm.MaKhoaHoc"
                  :options="allCourseOptions"
                  value-by="value"
                  text-by="text"
                  label="Khóa học quan tâm *"
                  placeholder="Chọn khóa học..."
                />
                <div class="sm:col-span-2 flex justify-end mt-2">
                  <VaButton type="submit" :loading="submittingReserve" size="large" icon="send">
                    Gửi đăng ký giữ chỗ
                  </VaButton>
                </div>
              </form>
            </VaCardContent>
          </VaCard>
        </div>
      </section>
    </main>

    <footer id="lien-he" class="bg-slate-900 text-slate-300 py-8 px-4">
      <div class="max-w-7xl mx-auto grid sm:grid-cols-3 gap-6 text-sm">
        <div>
          <div class="font-bold text-white text-base mb-2">Trung tâm Anh ngữ ECMS</div>
          <p>Địa chỉ: Khu II, Đường 3/2, Ninh Kiều, TP. Cần Thơ</p>
        </div>
        <div>
          <div class="font-bold text-white text-base mb-2">Liên hệ tư vấn</div>
          <p>Hotline: 0292 3831 530</p>
          <p>Email: tuyensinh@ecms.edu.vn</p>
        </div>
        <div>
          <div class="font-bold text-white text-base mb-2">Giờ làm việc</div>
          <p>Thứ 2 – Thứ 7: 07:30 – 21:00</p>
          <p>Chủ nhật: 08:00 – 17:00</p>
        </div>
      </div>
    </footer>

    <VaModal v-model="showCourseModal" title="Chi tiết khóa học" size="medium" hide-default-actions>
      <VaInnerLoading :loading="loadingDetail">
        <div v-if="courseDetail" class="space-y-4">
          <div>
            <div class="text-xs uppercase font-bold text-primary">{{ courseDetail.TenLoTrinh }}</div>
            <h3 class="text-xl font-bold">{{ courseDetail.TenKhoaHoc }}</h3>
            <p class="text-sm text-[var(--va-secondary)] mt-1">{{ courseDetail.MoTa }}</p>
          </div>
          <div class="grid grid-cols-2 gap-3 bg-[var(--va-background-element)] p-3 rounded-lg text-sm">
            <div>
              Cấp độ: <strong>Thứ tự {{ courseDetail.ThuTu }}</strong>
            </div>
            <div>
              Điểm đầu vào tối thiểu: <strong>{{ courseDetail.DiemDauVaoToiThieu }}</strong>
            </div>
            <div>
              Tổng số buổi: <strong>{{ courseDetail.TongSoBuoi }} buổi</strong>
            </div>
            <div>
              Số buổi/tuần: <strong>{{ courseDetail.SoBuoiTrongTuan }} buổi</strong>
            </div>
            <div class="col-span-2">
              Học phí: <strong class="text-primary text-base">{{ formatCurrency(courseDetail.HocPhi) }}</strong>
            </div>
          </div>
          <div>
            <div class="font-semibold text-sm mb-2">Lớp học đang mở / sắp khai giảng:</div>
            <div v-if="courseDetail.LopSapMo?.length" class="space-y-2">
              <div
                v-for="cls in courseDetail.LopSapMo"
                :key="cls.MaLop"
                class="p-2.5 rounded border border-[var(--va-background-border)] text-sm flex justify-between items-center"
              >
                <div>
                  <div class="font-semibold">{{ cls.TenLop }}</div>
                  <div class="text-xs text-[var(--va-secondary)]">
                    {{ cls.LichHocTuan }} • {{ cls.TenPhong }} • GV: {{ cls.TenGiangVien }}
                  </div>
                </div>
                <VaBadge :text="`${cls.SiSoHienTai}/${cls.SiSoToiDa} HV`" color="info" />
              </div>
            </div>
            <p v-else class="text-sm text-[var(--va-secondary)]">Đang cập nhật lịch lớp mới.</p>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <VaButton preset="secondary" @click="showCourseModal = false">Đóng</VaButton>
            <VaButton
              color="primary"
              @click="
                () => {
                  selectCourseForReserve(courseDetail.MaKhoaHoc)
                  showCourseModal = false
                }
              "
            >
              Đăng ký giữ chỗ khóa này
            </VaButton>
          </div>
        </div>
      </VaInnerLoading>
    </VaModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import VuesticLogo from '../../components/VuesticLogo.vue'
import api from '../../services/api'
import { isTokenValid, formatCurrency, formatDate, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const isLoggedIn = computed(() => isTokenValid())

const roadmaps = ref<any[]>([])
const loadingRoadmaps = ref(false)
const selectedRoadmapFilter = ref<string>('')

const showCourseModal = ref(false)
const loadingDetail = ref(false)
const courseDetail = ref<any>(null)

const reserveForm = ref({
  HoTen: '',
  SoDienThoai: '',
  Email: '',
  MaKhoaHoc: '',
})
const submittingReserve = ref(false)
const reservationResult = ref<any>(null)

const roadmapFilterOptions = computed(() => roadmaps.value.map((r) => ({ value: r.MaLoTrinh, text: r.TenLoTrinh })))

const filteredRoadmaps = computed(() => {
  if (!selectedRoadmapFilter.value) return roadmaps.value
  return roadmaps.value.filter((r) => r.MaLoTrinh === selectedRoadmapFilter.value)
})

const allCourseOptions = computed(() => {
  const opts: Array<{ value: string; text: string }> = []
  for (const rm of roadmaps.value) {
    for (const c of rm.KhoaHoc || []) {
      opts.push({ value: c.MaKhoaHoc, text: `${c.TenKhoaHoc} (${rm.TenLoTrinh})` })
    }
  }
  return opts
})

const fetchRoadmaps = async () => {
  loadingRoadmaps.value = true
  try {
    const res = await api.get<any[]>('/public/roadmaps')
    roadmaps.value = res.data || []
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loadingRoadmaps.value = false
  }
}

const openCourseDetail = async (maKhoaHoc: string) => {
  showCourseModal.value = true
  loadingDetail.value = true
  courseDetail.value = null
  try {
    const res = await api.get(`/public/courses/${maKhoaHoc}`)
    courseDetail.value = res.data
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
    showCourseModal.value = false
  } finally {
    loadingDetail.value = false
  }
}

const selectCourseForReserve = (maKhoaHoc: string) => {
  reserveForm.value.MaKhoaHoc = maKhoaHoc
  document.getElementById('giu-cho')?.scrollIntoView({ behavior: 'smooth' })
}

const submitReservation = async () => {
  if (!reserveForm.value.HoTen.trim() || !reserveForm.value.SoDienThoai.trim() || !reserveForm.value.MaKhoaHoc) {
    return notify({ message: 'Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Khóa học', color: 'warning' })
  }
  submittingReserve.value = true
  try {
    const res = await api.post('/public/reservations', reserveForm.value)
    reservationResult.value = res.data
    notify({ message: res.message, color: 'success' })
    reserveForm.value = { HoTen: '', SoDienThoai: '', Email: '', MaKhoaHoc: reserveForm.value.MaKhoaHoc }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    submittingReserve.value = false
  }
}

onMounted(fetchRoadmaps)
</script>
