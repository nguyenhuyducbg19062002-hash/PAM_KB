<template>
  <div>
    <div class="row" style="margin-bottom: 8px">
      <el-tag :type="tagType">{{ statusLabel }}</el-tag>
      <span class="stat">{{ job?.stage }}</span>
      <span class="grow"></span>
      <span class="stat">Chi phí ≈ <b>{{ money(job?.cost) }}</b> · vào {{ k(job?.inputTokens) }} · ra {{ k(job?.outputTokens) }} · cache {{ k(job?.cacheReadTokens) }}</span>
      <el-button v-if="running" size="small" type="danger" plain @click="cancel">Dừng</el-button>
    </div>
    <div v-if="job?.message && !running" class="muted" style="margin-bottom: 8px">{{ job.message }}</div>
    <div ref="box" class="log" :style="{ height: height }">
      <div v-for="e in events" :key="e.seq" :class="e.type">{{ prefix(e) }}{{ e.text }}</div>
      <div v-if="!events.length" class="tool">Đang khởi động…</div>
    </div>
    <div v-for="q in job?.questions || []" :key="q.id" class="card" style="margin-top: 12px; border-color: #f59e0b">
      <b>Claude cần bạn quyết định</b> <el-tag size="small" type="warning">{{ q.id }}</el-tag>
      <span v-if="q.from" class="muted"> · {{ q.from }}</span>
      <div style="white-space: pre-wrap; margin: 8px 0">{{ q.text }}</div>
      <div class="row">
        <el-input v-model="replies[q.id]" class="grow" type="textarea" :rows="2" placeholder="Trả lời…" />
        <el-button type="primary" @click="sendReply(q.id)">Gửi</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import api, { money } from '../api'

const props = defineProps({ jobId: String, height: { type: String, default: '460px' } })
const emit = defineEmits(['finished', 'update'])
const job = ref(null)
const events = ref([])
const box = ref(null)
const replies = reactive({})
let timer = null
let fails = 0

const running = computed(() => job.value && ['RUNNING', 'WAITING_USER', 'QUEUED'].includes(job.value.status))
const statusLabel = computed(() => ({ RUNNING: 'Đang chạy', WAITING_USER: 'Chờ bạn trả lời', QUEUED: 'Xếp hàng chờ Omni', DONE: 'Xong', FAILED: 'Lỗi', CANCELLED: 'Đã dừng', PAUSED: 'Tạm dừng' })[job.value?.status] || '…')
const tagType = computed(() => ({ RUNNING: 'primary', WAITING_USER: 'warning', QUEUED: 'warning', DONE: 'success', FAILED: 'danger', CANCELLED: 'info', PAUSED: 'warning' })[job.value?.status] || 'info')
const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : n || 0)
const prefix = (e) => ({ claude: '🤖 ', tool: '   · ', 'tool-result': '     ', question: '❓ ', user: '👤 ', error: '⚠ ' })[e.type] || ''

async function poll() {
  if (!props.jobId) return
  try {
    const since = events.value.length ? events.value[events.value.length - 1].seq : 0
    const r = await api.get(`/jobs/${props.jobId}`, { params: { since } })
    const atBottom = box.value && box.value.scrollHeight - box.value.scrollTop - box.value.clientHeight < 60
    for (const e of r.events) {
      const i = events.value.findIndex((x) => x.seq === e.seq)
      if (i >= 0) events.value[i] = e
      else events.value.push(e)
    }
    const was = job.value?.status
    job.value = r
    emit('update', r)
    if (atBottom || !was) nextTick(() => box.value && (box.value.scrollTop = box.value.scrollHeight))
    fails = 0
    if (!['RUNNING', 'WAITING_USER', 'QUEUED'].includes(r.status)) {
      stop()
      if (was) emit('finished', r)
      return
    }
  } catch {
    // backend tắt hoặc tác vụ không còn (app khởi động lại): thử vài lần rồi dừng, không báo lỗi mỗi giây
    if (++fails >= 3) { stop(); return }
  }
  timer = setTimeout(poll, fails ? 3000 : 1000)
}

function stop() { if (timer) clearTimeout(timer); timer = null }

async function cancel() { await api.post(`/jobs/${props.jobId}/cancel`) }
// mỗi câu hỏi một ô trả lời, gửi kèm ID; câu đã hết hạn sẽ bị backend từ chối (báo lỗi), không bị gán nhầm sang câu khác
async function sendReply(qid) {
  const text = (replies[qid] || '').trim()
  if (!text) return
  await api.post(`/jobs/${props.jobId}/answer`, { questionId: qid, text })
  delete replies[qid] // chỉ xóa ô khi gửi được
}

watch(() => props.jobId, () => { stop(); fails = 0; events.value = []; job.value = null; poll() }, { immediate: true })
onBeforeUnmount(stop)
</script>
