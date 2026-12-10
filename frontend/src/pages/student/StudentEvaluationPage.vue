<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-2xl font-bold">Đánh giá chất lượng giảng dạy cuối khóa</h1>
      <p class="text-sm text-[var(--va-secondary)]">
        Phản hồi khách quan về giảng viên và chất lượng tổ chức khóa học (mỗi lượt học gửi 1 phiếu)
      </p>
    </div>

    <VaInnerLoading :loading="loading">
      <div v-if="evaluations.length === 0" class="text-sm text-[var(--va-secondary)]">
        Bạn chưa có khóa học nào để đánh giá.
      </div>
      <div class="grid md:grid-cols-2 gap-4">
        <VaCard v-for="item in evaluations" :key="item.MaGhiDanh">
          <VaCardTitle class="flex justify-between items-center">
            <span>{{ item.TenKhoaHoc }} ({{ item.TenLop }})</span>
            <VaBadge
              :text="item.DaDanhGia ? 'Đã gửi đánh giá' : 'Chưa đánh giá'"
              :color="item.DaDanhGia ? 'success' : 'warning'"
            />
          </VaCardTitle>
          <VaCardContent class="space-y-3">
            <div class="text-sm text-[var(--va-secondary)]">
              Giảng viên: <strong>{{ item.TenGiangVien }}</strong>
            </div>

            <div v-if="item.DaDanhGia" class="bg-[var(--va-background-element)] p-3 rounded text-sm space-y-1">
              <div>
                Điểm giảng viên: <strong>{{ item.DiemGiangVien }} / 5.0</strong>
              </div>
              <div>
                Điểm chất lượng khóa học: <strong>{{ item.DiemChatLuong }} / 5.0</strong>
              </div>
              <div v-if="item.GopY">
                Góp ý: <em>{{ item.GopY }}</em>
              </div>
              <div class="text-xs text-[var(--va-secondary)]">Đã gửi lúc: {{ formatDateTime(item.NgayGui) }}</div>
            </div>

            <form v-else class="space-y-3" @submit.prevent="submitEval(item)">
              <div class="grid grid-cols-2 gap-3">
                <VaInput
                  v-model.number="drafts[item.MaGhiDanh].DiemGiangVien"
                  type="number"
                  step="0.5"
                  min="1"
                  max="5"
                  label="Điểm giảng viên (1-5) *"
                  required
                />
                <VaInput
                  v-model.number="drafts[item.MaGhiDanh].DiemChatLuong"
                  type="number"
                  step="0.5"
                  min="1"
                  max="5"
                  label="Chất lượng khóa (1-5) *"
                  required
                />
              </div>
              <VaTextarea v-model="drafts[item.MaGhiDanh].GopY" label="Góp ý (tùy chọn)" />
              <div class="flex justify-end">
                <VaButton type="submit" color="primary" :loading="submittingId === item.MaGhiDanh" icon="send">
                  Gửi đánh giá
                </VaButton>
              </div>
            </form>
          </VaCardContent>
        </VaCard>
      </div>
    </VaInnerLoading>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useToast } from 'vuestic-ui'
import api from '../../services/api'
import { formatDateTime, extractErrorMessage } from '../../utils/auth'

const { init: notify } = useToast()
const evaluations = ref<any[]>([])
const loading = ref(false)
const submittingId = ref('')
const drafts = reactive<Record<string, { DiemGiangVien: number; DiemChatLuong: number; GopY: string }>>({})

const fetchEvaluations = async () => {
  loading.value = true
  try {
    const res = await api.get('/student/evaluations')
    evaluations.value = res.data || []
    for (const item of evaluations.value) {
      if (!item.DaDanhGia && !drafts[item.MaGhiDanh]) {
        drafts[item.MaGhiDanh] = { DiemGiangVien: 5, DiemChatLuong: 5, GopY: '' }
      }
    }
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    loading.value = false
  }
}

const submitEval = async (item: any) => {
  submittingId.value = item.MaGhiDanh
  try {
    const res = await api.post('/student/evaluations', {
      MaGhiDanh: item.MaGhiDanh,
      ...drafts[item.MaGhiDanh],
    })
    notify({ message: res.message, color: 'success' })
    await fetchEvaluations()
  } catch (err) {
    notify({ message: extractErrorMessage(err), color: 'danger' })
  } finally {
    submittingId.value = ''
  }
}

onMounted(fetchEvaluations)
</script>
