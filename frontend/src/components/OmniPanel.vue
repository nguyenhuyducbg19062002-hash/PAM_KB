<template>
  <div>
    <div class="card">
      <p v-if="seed" class="muted" style="margin-top: 0">
        Engine <code>Seedance25-Pipeline v4</code> ({{ project.videoEngine === 'SEEDANCE_HAPPYWAN' ? 'route happywan-45s · 50 ảnh' : 'route 888api-30img · 30 ảnh' }},
        clip tối đa <b>{{ project.clipSeconds || (project.videoEngine === 'SEEDANCE_HAPPYWAN' ? 45 : 30) }}s</b>): app chuyển kịch bản sang định dạng Seedance (giữ nguyên từng câu thoại, kiểm lại bằng máy),
        chạy <code>node src/cli.mjs run</code>; mỗi lần dừng ở <b>EXIT 10/11</b> thì giao Claude viết / sửa đúng file trong <code>PENDING.md</code>, tới khi xuất
        <b>2 file Excel</b> (prompt video + prompt ảnh tham chiếu). Tối đa 4 cảnh / clip, clip nối qua tập, không giới hạn ký tự prompt.
      </p>
      <p v-else class="muted" style="margin-top: 0">
        Bộ gốc <code>Omni-Flash-Pipeline Nhánh B 15s</code> (không sửa engine): app chạy <code>node run-pipeline.mjs</code>, mỗi lần dừng ở
        <b>EXIT 10</b> thì giao việc của STAGE cho Claude rồi chạy lại, tới khi xuất <b>đúng 6 file</b>. PLANS phim dài: pilot cảnh đầu →
        các cảnh còn lại chia cho nhiều Claude theo đợt (mỗi Claude một bản sao riêng), giữa các đợt ghi <code>HANDOFF.md</code>.
      </p>
      <div class="steps">
        <span v-for="(s, i) in STAGES" :key="s" :class="stageClass(i)">{{ stageIdx > i ? '✔' : stageIdx === i ? '▶' : '○' }} {{ s }}</span>
      </div>
      <div class="row" style="margin-top: 10px">
        <span class="stat">Phim: <b>{{ project.film || '(chưa tạo)' }}</b> · bước: <b>{{ project.omniStage || '—' }}</b>
          <template v-if="info.segments"> · {{ info.segments }} segment · {{ info.plans || 0 }} file plan</template></span>
        <span class="grow"></span>
      </div>
      <div v-if="!seed" class="muted" style="margin-top: 4px">Engine: bản Omni-Flash-Pipeline-15s mới (23/11/2026) — prompt theo shot (omni-prompt/4 lean), không còn bước TIMING và kiểu văn xuôi. Luôn áp dụng quy chuẩn “Giữ bối cảnh, vị trí đồ vật và hướng nhìn khi đối thoại”.</div>
    </div>

    <!-- dự báo + xác nhận -->
    <div v-if="fc" class="card" :class="{ 'fc-card': !project.film }">
      <div class="row"><b>📊 Dự báo khối lượng & chi phí bước {{ seed ? 'Seedance' : 'Omni' }}</b><span class="muted">(chưa gọi Claude — chỉ đếm chữ kịch bản)</span></div>
      <div v-if="!fc.words" class="warn-box">Chưa có kịch bản trong input/. {{ project.mode === 'SCRIPT' ? 'Dán ở tab “② Kịch bản có sẵn”.' : 'Duyệt kịch bản ở tab Writer (cầu nối tự chép sang).' }}</div>
      <template v-else>
        <div class="fc-grid">
          <div><div class="big">{{ fc.words.toLocaleString() }}</div><div class="muted">chữ kịch bản</div></div>
          <div><div class="big">{{ fc.segmentsActual || `${fc.segmentsLow}–${fc.segmentsHigh}` }}</div><div class="muted">segment ≤{{ fc.segmentSeconds || 15 }}s {{ fc.segmentsActual ? '(engine đã chia)' : '(ước tính)' }}</div></div>
          <div><div class="big">{{ fc.videoMinutesLow }}–{{ fc.videoMinutesHigh }}</div><div class="muted">phút video</div></div>
          <div><div class="big">${{ fc.usdLow }}–{{ fc.usdHigh }}</div><div class="muted">token {{ fc.engineCli ? '(giá quy đổi — gói Claude)' : '(API)' }}</div></div>
          <div><div class="big">{{ fc.mtokLow }}–{{ fc.mtokHigh }}M</div><div class="muted">token ngữ cảnh</div></div>
        </div>
        <div class="muted" style="margin-top: 6px">
          <template v-if="fc.writerMinutes">Writer ước tính <b>{{ fc.writerMinutes }} phút</b> (lời nói ÷ 90, chữ biểu diễn ÷ 200). Segment trung bình ~11s (tối đa 15s). </template>
          Công thức: ~${{ fc.usdSetup }} dựng phim (SPEAKERS…STAGING) + ${{ fc.usdPerSegLow }}–{{ fc.usdPerSegHigh }} × số segment (PLANS, FIX, VOICETAGS, SUMMARIES);
          {{ fc.wordsPerSegLow }}–{{ fc.wordsPerSegHigh }} chữ / segment — {{ fc.calibratedFrom ? `hiệu chỉnh từ ${fc.calibratedFrom} phim đã làm trong app` : 'hệ số đo trên Page Six / Mayfair' }}.
          <template v-if="seed">Seedance: hệ số đo trên 1 phim mẫu (4 cảnh, 9 segment 30s = $23,4) — coi là ước lượng thô, sẽ chính xác dần khi có thêm phim. </template>
          Đã tiêu cho bước prompt: ${{ (fc.spentOmni || 0).toFixed(2) }}. Giới hạn mỗi lần chạy: {{ fc.maxCostPerRun ? '$' + fc.maxCostPerRun : 'không' }}.
          <template v-if="fc.engineCli"> Ở chế độ gói Claude, phim ~{{ fc.segmentsHigh }} segment có thể cần nhiều khung 5 giờ — app tự tạm dừng khi chạm hạn mức.</template>
        </div>
        <div v-if="fc.targetMinutes" class="muted" style="margin-top: 6px">
          🎯 Mục tiêu biên kịch: <b>{{ fc.targetMinutes }} phút</b>
          <template v-if="fc.plannedMinutes"> · engine đã chia: <b>{{ fc.plannedMinutes }} phút</b></template>
          (×{{ fc.lengthRatio }})
          <span v-for="e in (fc.episodes || []).filter((x) => x.ratio)" :key="e.ep" :style="{ marginLeft: '6px', color: e.ratio > 1.3 ? '#c0392b' : 'inherit' }">{{ e.ep }} ×{{ e.ratio }}</span>
        </div>
        <div v-if="fc.lengthWarning" class="warn-box" style="margin-top: 6px">⚠ {{ fc.lengthWarning }}</div>
      </template>
    </div>

    <div class="card">
      <div class="row">
        <el-checkbox v-if="!project.film" v-model="accept">Tôi đã xem dự báo và muốn chạy</el-checkbox>
        <el-tooltip v-if="!seed" content="Omni xong thì app tự viết lại prompt theo khuôn đã test (≤15s, ≤5 cú, FIXED STAGING khóa trái/phải, cận ghi nửa khung + hướng nhìn, không chữ chồng hình) vào thư mục “… - FLOW” cạnh thư mục giao — mở thư mục đó trong Studio_tool. Khoảng $0,17/prompt; chạy lại không tốn lại.">
          <el-checkbox :model-value="project.flowAfterOmni !== false" @update:model-value="(v) => { project.flowAfterOmni = v; save() }">Tự viết lại prompt khuôn ngắn (khóa trái/phải) khi xong</el-checkbox>
        </el-tooltip>
        <span class="grow"></span>
        <el-popconfirm v-if="project.film" title="Chạy lại TỪ ĐẦU (tạo phim mới trong engine từ input/ hiện tại)? Phim cũ trong engine vẫn còn." @confirm="run(true)">
          <template #reference><el-button :disabled="running">Chạy lại từ đầu</el-button></template>
        </el-popconfirm>
        <el-button type="primary" :loading="running" :disabled="!canRun" @click="run(false)">
          {{ project.film ? (project.omniStage === 'DONE' ? '▶ Chạy lại để kiểm / xuất lại' : '▶ Tiếp tục') : (seed ? '▶ Chạy Seedance' : '▶ Chạy Omni') }}
        </el-button>
      </div>
      <div v-if="!(project.ruleIds || []).length" class="warn-box">⚠ Chưa chọn bộ quy chuẩn nội dung — app sẽ không chạy.</div>
    </div>

    <div v-if="jobId" class="card">
      <JobLog :job-id="jobId" height="420px" @update="onUpdate" @finished="onFinished" />
    </div>

    <div class="card">
      <div class="row"><b>🎬 Chuyển sang Google Flow Omni (≤15s)</b><span class="muted">— viết lại prompt theo khuôn đã test (≤15s, ≤5 cú, khóa trái/phải, không chữ chồng hình, ~3 nghìn ký tự)</span></div>
      <div class="muted" style="margin: 6px 0">Nguồn: thư mục kết quả <b>Omni</b> (6 file, mỗi segment thành đúng 1 prompt cùng thời lượng, chép kèm ảnh tham chiếu đã duyệt) hoặc bộ <b>Seedance</b> 2 file Excel (<code>*-video-prompts.xlsx</code> + <code>*-reference-prompts.xlsx</code>, clip dài được tách ≤15s). Kết quả cùng định dạng — Studio_tool mở thẳng, chọn <b>VEO → omi-1.2</b>. Mỗi clip 1 lượt Claude (bước “flow” trong Cài đặt); chạy lại thì clip đã chuyển được dùng lại.</div>
      <div class="row"><span style="width: 110px">Thư mục nguồn</span><el-input v-model="flow.src" size="small" class="grow" placeholder="D:\...\IDEA 38" /></div>
      <div class="row" style="margin-top: 4px"><span style="width: 110px">Thư mục kết quả</span><el-input v-model="flow.out" size="small" class="grow" placeholder="phải nằm ngoài thư mục nguồn" /></div>
      <div class="row" style="margin-top: 6px">
        <span>Chạy thử</span><el-input-number v-model="flow.limit" :min="0" size="small" style="width: 110px" /><span class="muted">clip đầu (0 = tất cả)</span>
        <span class="grow"></span>
        <el-button type="primary" :loading="flowRunning" :disabled="flowRunning || !flow.src || !flow.out || !(project.ruleIds || []).length" @click="runFlow">▶ Chuyển sang Flow Omni</el-button>
      </div>
      <div v-if="flowJob" style="margin-top: 8px"><JobLog :job-id="flowJob" height="260px" @finished="flowRunning = false" /></div>
    </div>

    <div v-if="info.workspace" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane :label="info.report ? 'REPORT.md (quyết định cần duyệt)' : 'REPORT.md (chưa có)'" name="report">
          <div v-if="info.report" class="report">{{ info.report }}</div>
          <div v-else class="muted" style="padding: 20px 0">Có khi pipeline chạy xong.</div>
        </el-tab-pane>
        <el-tab-pane label="📈 Thống kê bước" name="stats">
          <div class="muted" style="margin-bottom: 6px">Mỗi lần pipeline dừng ở một STAGE là 1 vòng. “Lặp lại” = pipeline trả đúng yêu cầu như vòng trước (Claude chưa xử lý được) — bước nào lặp nhiều là chỗ engine/gate đáng xem lại với sếp. Phút và $ là phần Claude làm sau khi pipeline dừng ở bước đó.</div>
          <el-table :data="info.stageStats || []" size="small" border>
            <el-table-column prop="stage" label="STAGE" width="140" />
            <el-table-column prop="rounds" label="Số vòng" width="90" />
            <el-table-column label="Lặp lại" width="90"><template #default="{ row }"><span :style="{ color: row.repeats ? '#dc2626' : '' }">{{ row.repeats }}</span></template></el-table-column>
            <el-table-column prop="minutes" label="Phút" width="90" />
            <el-table-column label="$ (quy đổi)" width="110"><template #default="{ row }">${{ row.usd.toFixed(2) }}</template></el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane v-if="seed" :label="info.pending ? 'PENDING.md (việc engine đang chờ)' : 'PENDING.md (chưa có)'" name="pending">
          <div v-if="info.pending" class="report">{{ info.pending }}</div>
          <div v-else class="muted" style="padding: 20px 0">Có khi engine dừng chờ Claude viết file.</div>
        </el-tab-pane>
        <el-tab-pane v-if="seed" :label="info.decisions ? 'DECISIONS.md' : 'DECISIONS.md (chưa có)'" name="decisions">
          <div v-if="info.decisions" class="report">{{ info.decisions }}</div>
          <div v-else class="muted" style="padding: 20px 0">Các quyết định của phim (đạo cụ, ảnh…) — mục “open” là chờ chủ dự án.</div>
        </el-tab-pane>
        <el-tab-pane v-if="!seed" :label="info.handoff ? 'HANDOFF.md' : 'HANDOFF.md (chưa có)'" name="handoff">
          <div v-if="info.handoff" class="report">{{ info.handoff }}</div>
          <div v-else class="muted" style="padding: 20px 0">App ghi sau mỗi đợt PLANS song song.</div>
        </el-tab-pane>
      </el-tabs>
      <div class="row" style="margin-top: 8px">
        <span class="muted grow">{{ info.workspace }}</span>
        <el-button size="small" @click="open('workspace')">📂 Thư mục phim (engine)</el-button>
        <el-button size="small" @click="open('logs')">📜 Log</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import JobLog from './JobLog.vue'

const props = defineProps({ id: String, project: Object, save: Function })
const emit = defineEmits(['changed'])
const seed = computed(() => (props.project.videoEngine || 'OMNI') !== 'OMNI')
const STAGES_OMNI = ['SPEAKERS', 'SPECS', 'BRIEF', 'STAGING', 'PLANS', 'FIX', 'CONFLICTS', 'VOICETAGS', 'SUMMARIES', 'DONE']
const STAGES_SEED = ['INTAKE', 'REFS', 'CONTRACTS', 'DIRECT', 'FIX', 'EXPORT', 'DONE']
const STAGES = computed(() => (seed.value ? STAGES_SEED : STAGES_OMNI))
const info = ref({})
const fc = ref(null)
const jobId = ref('')
const running = ref(false)
const accept = ref(false)
const tab = ref('report')
const flow = ref({ src: '', out: '', limit: 3 })
const flowJob = ref('')
const flowRunning = ref(false)
async function loadFlow() {
  const f = await api.get(`/projects/${props.id}/flow-convert`)
  if (!flow.value.src) flow.value.src = f.src
  if (!flow.value.out) flow.value.out = f.out
  if (f.jobId) flowJob.value = f.jobId
}
async function runFlow() {
  flowRunning.value = true
  try {
    const j = await api.post(`/projects/${props.id}/flow-convert`, flow.value)
    flowJob.value = j.id
  } catch (e) {
    flowRunning.value = false
  }
}

const stageIdx = computed(() => STAGES.value.indexOf(props.project.omniStage))
const stageClass = (i) => (stageIdx.value > i || props.project.omniStage === 'DONE' ? 'done' : stageIdx.value === i ? 'now' : '')
const canRun = computed(() => !running.value && (props.project.ruleIds || []).length && (props.project.film || (accept.value && fc.value?.words)))

async function load() {
  info.value = await api.get(`/projects/${props.id}/omni`)
  const j = info.value.job
  const alive = ['RUNNING', 'WAITING_USER', 'QUEUED'].includes(j?.status)
  if (j && (!jobId.value || (alive && j.id !== jobId.value))) { jobId.value = j.id; running.value = alive }
  try { fc.value = await api.get(`/projects/${props.id}/forecast`) } catch { fc.value = null }
}

async function run(fresh) {
  await props.save()
  const j = await api.post(`/projects/${props.id}/omni`, { fresh, acceptForecast: !props.project.film || fresh })
  jobId.value = j.id
  running.value = true
  if (j.status === 'QUEUED') ElMessage.info('Bước prompt đang chạy dự án khác — dự án này đã vào hàng chờ, sẽ tự chạy khi tới lượt.')
}

function onUpdate(j) {
  running.value = ['RUNNING', 'WAITING_USER', 'QUEUED'].includes(j.status)
  const m = /Bước\s+([A-Z]+)/.exec(j.stage || '')
  if (m) props.project.omniStage = m[1]
}

async function onFinished(j) {
  if (j.status === 'PAUSED') ElMessage.warning(j.message || 'Đã tạm dừng')
  await load()
  emit('changed')
}

async function open(which) { await api.post(`/projects/${props.id}/open-folder`, { which }) }

onMounted(() => { load(); loadFlow() })
defineExpose({ refresh: () => Promise.all([load(), loadFlow()]) })
</script>

<style scoped>
.steps { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 13px; color: var(--muted); }
.steps .done { color: var(--ok); font-weight: 600; }
.steps .now { color: var(--accent-2); font-weight: 700; }
.fc-card { border-color: var(--accent); }
.fc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-top: 10px; }
.fc-grid > div { background: var(--panel-2); border: 1px solid var(--line); border-radius: var(--r-md); padding: 10px 12px; }
.big { font-family: var(--font-display); font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
.warn-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #92400e; margin-top: 8px; }
</style>
