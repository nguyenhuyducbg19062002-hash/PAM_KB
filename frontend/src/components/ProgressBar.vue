<template>
  <div v-if="g" class="pbar" :class="statusClass">
    <div class="row top">
      <span class="status">
        <span v-if="g.running" class="spin">⏳</span>
        <span v-else-if="job && job.status === 'PAUSED'">⏸</span>
        <span v-else-if="job && job.status === 'FAILED'">⛔</span>
        <span v-else-if="g.done === g.total">✅</span>
        <span v-else>●</span>
        <b>{{ headline }}</b>
        <span v-if="job" class="muted">
          · {{ g.running ? 'đã chạy' : 'lần chạy gần nhất' }} {{ dur }}
          <template v-if="job.cost"> · ${{ job.cost.toFixed(2) }}</template>
        </span>
      </span>
      <span class="grow"></span>
      <span class="muted">{{ g.done }}/{{ g.total }} bước</span>
      <el-button v-if="g.running && job" size="small" type="danger" plain @click="stop">■ Dừng</el-button>
      <el-button v-else-if="['omni', 'omni-first', 'bridge', 'writer', 'writer-fix'].includes(next.action)" size="small" type="primary" :loading="busy" @click="go">
        {{ next.label }}
      </el-button>
      <el-button v-else-if="next.action === 'goto'" size="small" type="primary" plain @click="$emit('tab', next.tab)">{{ next.label }} →</el-button>
    </div>
    <el-progress :percentage="pct" :stroke-width="10" :show-text="false" :status="g.done === g.total ? 'success' : job && job.status === 'FAILED' ? 'exception' : ''"
                 :striped="g.running" :striped-flow="g.running" :duration="12" />
    <div class="steps">
      <span v-for="s in g.steps" :key="s.key" class="st" :class="s.state" :title="s.state === 'stopped' ? 'Dừng ở bước này — bấm Chạy tiếp' : ''" @click="$emit('tab', s.tab)">
        {{ s.state === 'done' ? '✔' : s.state === 'now' ? '▶' : s.state === 'stopped' ? '⏸' : '○' }} {{ s.label }}
      </span>
    </div>
    <div v-if="next.why && !g.running" class="why muted">{{ next.why }}</div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '../api'

const props = defineProps({ id: String })
const emit = defineEmits(['tab', 'changed'])
const g = ref(null)
const busy = ref(false)
const now = ref(Date.now())
let timer = null
let running = null // mã việc đang chạy ở lần hỏi trước

const job = computed(() => g.value?.job || null)
const next = computed(() => g.value?.next || {})
const KIND = { writer: 'Writer', bridge: 'Chuyển sang Omni', omni: 'Prompt video', idea: 'Gợi ý IDEA', meta: 'Phát hành' }
const headline = computed(() => {
  const j = job.value
  if (g.value.running && j) return `Đang chạy ${KIND[j.kind] || j.kind}${j.stage ? ' — ' + j.stage : ''}`
  if (j && j.status === 'PAUSED') return `Tạm dừng: ${KIND[j.kind] || j.kind}${j.stage ? ' — ' + j.stage : ''}`
  if (j && j.status === 'FAILED') return `Lỗi ở ${KIND[j.kind] || j.kind}${j.stage ? ' — ' + j.stage : ''}`
  if (j && j.status === 'CANCELLED') return `Đã dừng: ${KIND[j.kind] || j.kind}`
  if (g.value.done === g.value.total) return 'Hoàn tất'
  return 'Không có tác vụ đang chạy'
})
const statusClass = computed(() => (g.value.running ? 'is-run' : job.value?.status === 'PAUSED' ? 'is-pause' : job.value?.status === 'FAILED' ? 'is-fail' : ''))
const pct = computed(() => {
  if (!g.value.total) return 0
  const half = g.value.steps.some((s) => s.state === 'now') ? 0.5 : 0
  return Math.min(100, Math.round(((g.value.done + half) / g.value.total) * 100))
})
const dur = computed(() => {
  const j = job.value
  if (!j) return ''
  const end = g.value.running || !j.endedAt ? now.value : j.endedAt
  const s = Math.max(0, Math.round((end - j.startedAt) / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h ? `${h} giờ ${m} phút` : m ? `${m} phút ${s % 60}s` : `${s}s`
})

async function load() {
  try {
    g.value = await api.get(`/projects/${props.id}/progress`)
    const now = g.value.running ? g.value.job?.id || 'x' : ''
    if (running !== null && now !== running) emit('changed') // một việc vừa bắt đầu, xong, hay nối sang việc khác
    running = now
  } catch { /* lỗi mạng tạm thời: lần sau thử lại */ }
}

async function go() {
  const a = next.value.action
  if (a === 'omni-first') {
    try {
      await ElMessageBox.confirm(`${next.value.why} Chạy Omni cho dự án này?`, 'Xác nhận dự báo', { confirmButtonText: 'Chạy', cancelButtonText: 'Hủy' })
    } catch { return }
  }
  busy.value = true
  try {
    await api.post(`/projects/${props.id}/progress/next`, { action: a })
    ElMessage.success('Đã bắt đầu')
    await load()
    emit('changed')
  } finally { busy.value = false }
}

async function stop() {
  try { await ElMessageBox.confirm('Dừng tác vụ đang chạy? Bấm Chạy tiếp để làm tiếp từ chỗ dừng.', 'Dừng', { type: 'warning' }) } catch { return }
  await api.post(`/jobs/${job.value.id}/cancel`)
  ElMessage.info('Đã gửi lệnh dừng')
}

function start() {
  clearInterval(timer)
  timer = setInterval(() => { now.value = Date.now(); if (!document.hidden) load() }, 3000)
}

watch(() => props.id, () => { g.value = null; running = null; load() })
onMounted(() => { load(); start() })
onBeforeUnmount(() => clearInterval(timer))
defineExpose({ load })
</script>

<style scoped>
.pbar { border: 1px solid var(--line); border-radius: var(--r-lg); padding: 12px 16px; margin-bottom: 14px; background: var(--panel); box-shadow: var(--shadow); }
.pbar.is-run { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft), var(--shadow); }
.pbar.is-pause { border-color: var(--warn); }
.pbar.is-fail { border-color: var(--bad); }
.top { margin-bottom: 8px; }
.status { display: inline-flex; gap: 6px; align-items: baseline; flex-wrap: wrap; }
.spin { display: inline-block; animation: spin 1.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.steps { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; font-size: 12px; }
.st { cursor: pointer; color: var(--ink-3); white-space: nowrap; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel-2); transition: border-color .15s; }
.st:hover { border-color: var(--ink-3); }
.st.done { color: var(--ok); border-color: #cfe7d9; background: #f1f8f3; }
.st.now { color: #1b1206; background: var(--accent); border-color: var(--accent); font-weight: 600; }
.st.stopped { color: #7a4f06; background: #fdf3dc; border-color: #f0d79a; font-weight: 600; }
.why { margin-top: 6px; font-size: 12.5px; }
:deep(.el-progress-bar__outer) { background: #ece8e0; }
</style>
