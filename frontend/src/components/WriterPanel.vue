<template>
  <div>
    <!-- ================= QUY TRÌNH ================= -->
    <div class="card">
      <p class="muted" style="margin-top: 0">
        Bộ viết của sếp — <code>MICRO_DRAMA v2.0-dev</code> (DNA thể loại) (<code>{{ info.dnaRoot }}</code>): app chạy đúng runner của gói
        <code>tools/run.py</code>, mỗi bước là một phiên Claude Code riêng.
        <b>Lần bấm đầu: bước 0–4 (nạp IDEA + DNA → thiết kế → chia tập → kiểm thiết kế độc lập → sửa + kiểm lại) rồi dừng ở cổng thiết kế</b>;
        bạn đọc thiết kế rồi bấm <b>Chạy tiếp</b> để viết các tập (bước 5–9: viết → QC độc lập + 2 người đọc mới → sửa → xuất).
        Bật Tự duyệt / Tự động hoàn toàn thì chạy một mạch 0–9. Muốn chỉ định thể loại: thêm dòng <code>GENRE: &lt;MÃ&gt;</code> (hoặc <code>GENRE: NONE</code>) vào IDEA.
        Runner tự chờ khi hết hạn mức 5 giờ; bấm Dừng rồi chạy lại thì làm tiếp từ bước đang dở. Cổng mở không có nghĩa kịch bản hay — vẫn phải đọc kịch bản cuối.
      </p>
      <div v-if="!info.found" class="warn-box">❌ Không thấy bộ viết MICRO_DRAMA ở <code>{{ info.dnaRoot }}</code>.</div>
      <div v-if="st && st.dnaStatus" class="muted">Runner: {{ st.dnaStatus }}<span v-if="st.dnaDesignAt"> · tới cổng thiết kế lúc {{ st.dnaDesignAt }}</span> · lượt chạy <code>{{ st.dnaSlug }}</code></div>
      <div v-if="st && !st.dnaSlug" class="warn-box">Kịch bản này viết bằng Writer Pipeline v0.1 (bộ cũ, đã gỡ khỏi app): đã có QC thì vẫn duyệt / dùng được; viết lại bằng MICRO_DRAMA: “Làm lại từ đầu”.</div>
      <div v-if="st" class="steps">
        <span v-for="s in steps" :key="s.label" :class="{ done: s.done }">{{ s.done ? '✔' : '○' }} {{ s.label }}</span>
      </div>
    </div>

    <!-- ================= IDEA ================= -->
    <div class="card">
      <div class="row" style="margin-bottom: 8px">
        <b>💡 IDEA</b>
        <div v-if="!locked" class="idea-tabs" style="margin-bottom: 0">
          <button type="button" class="idea-tab-btn" :class="{ active: src === 'manual' }" @click="src = 'manual'">✍ Tự nhập</button>
          <button type="button" class="idea-tab-btn" :class="{ active: src === 'ai' }" @click="src = 'ai'">🤖 AI gợi ý</button>
          <button type="button" class="idea-tab-btn" :class="{ active: src === 'competitor' }" @click="src = 'competitor'">🕵️ Cải biên từ đối thủ</button>
        </div>
        <span v-else class="muted">Đã khóa theo lần chạy này (<code>input.md</code>). Muốn đổi IDEA: “Làm lại từ đầu” (thư mục cũ được giữ).</span>
      </div>

      <div v-if="!locked && src !== 'manual' && ideaWait" class="muted" style="margin-bottom: 8px">⏳ Đang chờ Claude: {{ ideaWait }}. Chuyển tab, đăng xuất rồi vào lại vẫn nhận được kết quả.</div>
      <div v-if="!locked && src !== 'manual' && ideaError" class="warn-box" style="margin-bottom: 8px">{{ ideaError }}</div>
      <DraftNote v-if="!locked && src !== 'manual'" :draft="formDraft" />
      <div v-if="!locked && src === 'ai'" class="sub-box">
        <div class="row">
          <el-input v-model="aiGenre" placeholder="Thể loại" style="flex: 1; min-width: 160px" />
          <el-input v-model="aiTopic" :placeholder="formDraft.hint('Chủ đề (VD: chồng ngoại tình với bạn thân, mẹ chồng chiếm nhà…)')" style="flex: 2; min-width: 240px" @keyup.enter="brainstorm" />
          <el-input v-model="aiTone" placeholder="Tông cảm xúc" style="flex: 1; min-width: 140px" />
          <el-input v-model="aiHook" placeholder="Kiểu mở đầu" style="flex: 1; min-width: 140px" />
          <el-button type="primary" :loading="busyIdea" @click="brainstorm">✨ Gợi ý 3 IDEA</el-button>
        </div>
        <div v-for="(it, i) in ideas" :key="it.id || i" class="idea-option-card">
          <div class="row">
            <b>{{ it.title }}</b><span class="muted">{{ it.logline }}</span><span class="grow"></span>
            <el-button size="small" type="success" @click="useIdea(it.fullIdea)">👉 Dùng IDEA này</el-button>
          </div>
          <div class="idea-text">{{ it.fullIdea }}</div>
        </div>
      </div>

      <div v-if="!locked && src === 'competitor'" class="sub-box">
        <el-input v-model="competitorText" type="textarea" :rows="4" :placeholder="formDraft.loading.value ? 'Đang tải…' : 'Dán tóm tắt / transcript phim đối thủ. AI giữ cơ chế cảm xúc, đổi toàn bộ nhân vật, bối cảnh, sự kiện và lời thoại.'" />
        <div class="row" style="margin-top: 8px">
          <el-input v-model="remixStrategy" placeholder="Chiến lược cải biên (tùy chọn)" class="grow" />
          <el-button type="primary" :loading="busyIdea" :disabled="!competitorText.trim()" @click="remix">⚡ Bóc tách & cải biên</el-button>
        </div>
        <div v-if="remixResult" class="idea-option-card">
          <div class="row">
            <b>{{ remixResult.newTitle }}</b><span class="grow"></span>
            <el-button size="small" type="success" @click="useIdea(remixResult.remixedIdea)">👉 Dùng IDEA này</el-button>
          </div>
          <div class="muted" style="font-size: 12px">{{ remixResult.analysis }} · {{ remixResult.formula }}</div>
          <div class="idea-text">{{ remixResult.remixedIdea }}</div>
        </div>
      </div>

      <div v-if="!locked" class="target-box">
        <div class="row">
          <b>🎯 Mục tiêu sản xuất</b>
          <el-input-number v-model="tMin" :min="1" :max="240" size="small" /> <span class="muted">phút video</span>
          <el-input-number v-model="tSeg" :min="0" :max="2000" :step="10" size="small" /> <span class="muted">segment (0 = tự tính ~12 giây/segment)</span>
          <el-button size="small" @click="calc">Tính</el-button>
        </div>
        <div v-if="tg" class="muted" style="margin-top: 6px; line-height: 1.7">
          {{ tg.segments }} segment × ~{{ tg.secondsPerSegment }} giây<span v-if="!tg.secondsOk" style="color:#dc2626"> (lệch xa mức đo được 10–13 giây/segment)</span> →
          cần <b>~{{ tg.scenesRecommended }} cảnh</b> ({{ tg.scenesMin }}–{{ tg.scenesMax }}, mỗi cảnh 4–6 segment) · kịch bản khoảng <b>{{ tg.wordsLow.toLocaleString() }}–{{ tg.wordsHigh.toLocaleString() }} chữ</b>.<br>
          Ước thời gian: Writer ~{{ tg.writerMinutes }} phút + Omni ~{{ tg.omniMinutes }} phút ({{ tg.workers }} Claude song song) ≈ <b>{{ tg.totalHours }} giờ</b> ·
          chi phí quy đổi ≈ <b>${{ tg.usdLow }}–{{ tg.usdHigh }}</b> (Writer ~${{ tg.writerUsd }}, Omni ${{ tg.omniUsdLow }}–{{ tg.omniUsdHigh }}).
          <el-button size="small" type="primary" plain style="margin-left: 6px" @click="applyTarget">Áp vào TARGET_DURATION + số cảnh</el-button>
          <div>Cảnh 4–6 segment là mức rẻ và nhanh nhất đã đo: cảnh vụn (1–2 segment) làm phí cố định của mỗi worker bị nhân lên; cảnh quá dài (15+) kéo dài cả đợt song song.</div>
        </div>
      </div>
      <el-form label-position="top" style="margin-top: 8px">
        <el-form-item label="IDEA nguyên văn — được coi là dữ liệu; mục CẤM là ràng buộc cứng. Nên có: tên phim, thời lượng, nhân vật, lời hứa cảm xúc, món nợ, khoảnh khắc bắt buộc, kết quả, CẤM.">
          <DraftNote v-if="!locked" :draft="ideaDraft" :save="saveIdea" />
          <el-input v-model="project.writerIdea" type="textarea" :rows="10" class="mono" :disabled="locked" :placeholder="ideaDraft.hint('Dán toàn bộ IDEA vào đây')" />
        </el-form-item>
        <el-form-item label="Thời lượng đích (TARGET_DURATION)">
          <DraftNote v-if="!locked" :draft="targetDraft" />
          <el-input v-model="project.writerTarget" :disabled="locked" style="max-width: 360px" :placeholder="targetDraft.hint('Trống = lấy từ IDEA; IDEA không ghi = 30–40 phút')" />
        </el-form-item>
      </el-form>

      <div class="row">
        <span class="stat" v-if="st">Model <b>{{ st.model }}</b> · {{ st.engine || '' }} · bắt đầu {{ st.startedAt }}</span>
        <span class="grow"></span>
        <el-popconfirm v-if="st" title="Làm lại từ đầu? Thư mục hiện tại được giữ lại thành writer-old-… (không xóa)." @confirm="reset">
          <template #reference><el-button :disabled="running">Làm lại từ đầu</el-button></template>
        </el-popconfirm>
        <el-button v-if="!st || !st.qcDone" type="primary" :loading="running"
          :disabled="!project.writerIdea || !info.found || (st && !st.dnaSlug)" @click="run">
          {{ st && st.dnaDesignAt ? '▶ Chạy tiếp: viết các tập (bước 5–9)' : st ? '▶ Chạy tiếp' : '▶ Chạy MICRO_DRAMA (tới cổng thiết kế)' }}
        </el-button>
      </div>
    </div>

    <div v-if="jobId" class="card">
      <JobLog :job-id="jobId" height="300px" @update="(j) => (running = ['RUNNING', 'WAITING_USER'].includes(j.status))" @finished="onFinished" />
    </div>

    <!-- ================= THỜI LƯỢNG + ĐỊNH DẠNG ================= -->
    <div v-if="info.runtime && info.runtime.length" class="card">
      <div class="row"><b>⏱ Ước tính thời lượng</b>
        <span class="muted">bản Java của <code>estimate_runtime.py</code>: est = max(lời nói ÷ 90, chữ biểu diễn ÷ 200) — giả định, chưa đo trên video (±15%)</span>
      </div>
      <el-table :data="info.runtime" size="small" style="margin-top: 8px" :row-class-name="rowClass">
        <el-table-column prop="id" label="Tập" width="70" />
        <el-table-column prop="title" label="Tên tập" min-width="160" />
        <el-table-column prop="planned" label="Dự kiến" width="80" />
        <el-table-column prop="total" label="Tổng chữ" width="85" />
        <el-table-column prop="performed" label="Biểu diễn" width="90" />
        <el-table-column prop="spoken" label="Lời nói" width="80" />
        <el-table-column prop="est" label="est (phút)" width="90" />
        <el-table-column prop="verdict" label="So với Est. Runtime" width="150" />
      </el-table>
      <div class="muted" style="margin-top: 6px">Tổng est ≈ <b>{{ totalEst }}</b> phút. Không cắt/thêm để đuổi thời lượng — con số đi vào QC-REPORT để QC xử lý.</div>
      <div v-if="fc && fc.words" class="fc-box">
        🎬 <b>Dự báo cho bước làm prompt (chỉ để tham khảo, không đổi kịch bản):</b>
        {{ fc.words.toLocaleString() }} chữ → khoảng <b>{{ fc.segmentsLow }}–{{ fc.segmentsHigh }} segment 15s</b>
        ≈ <b>{{ fc.videoMinutesLow }}–{{ fc.videoMinutesHigh }} phút video</b> · chi phí Omni quy đổi ≈ <b>${{ fc.usdLow }}–{{ fc.usdHigh }}</b>.
        <span class="muted">Bảng chia tập của Writer có thể lệch xa số phút video thật (phim Mayfair: chia tập 35 phút → 342 segment ≈ 60+ phút). Muốn phim ngắn/rẻ hơn thì cân nhắc ở bước duyệt hoặc chạy vòng sửa.</span>
      </div>
      <div v-if="formatList.length" class="warn-box" style="margin-top: 10px">
        <b>Cảnh báo định dạng (mục 7)</b> — app không tự sửa (draft-1 là bản đóng băng). Dòng thoại sai dạng làm bộ ước tính đếm thiếu lời nói và bước làm prompt đọc sai:
        <div v-for="f in formatList" :key="f.id"><b>{{ f.id }}</b>: {{ f.issues.slice(0, 5).join(' · ') }}{{ f.issues.length > 5 ? ` … (+${f.issues.length - 5})` : '' }}</div>
      </div>
    </div>

    <!-- ================= QC + DUYỆT ================= -->
    <div v-if="st && st.qcDone" class="card approve-box">
      <div class="row">
        <b>✔ Duyệt kịch bản</b>
        <span v-if="st.approvedAt" class="ok">Đã duyệt <code>{{ st.approvedDraft }}</code> lúc {{ st.approvedAt }} — “{{ st.approvedNote }}”.
          <template v-if="project.mode !== 'WRITER'">App tự chuyển kịch bản + nhân vật sang định dạng Omni Nhánh B (xem log) → sang tab “③ Prompt Omni”.</template></span>
        <span class="grow"></span>
        <el-button v-if="st.approvedAt && project.mode !== 'WRITER'" size="small" :disabled="running" @click="rebridge">🔁 Chạy lại cầu nối Writer → Omni</el-button>
        <span v-else class="muted">Đọc QC-REPORT (quyết định, điều kiện chặn, dòng “Đủ dữ liệu chuyển sang storyboard”) rồi mới duyệt. App không tự duyệt theo điểm.</span>
      </div>
      <div v-if="!st.approvedAt" class="row" style="margin-top: 8px">
        <el-input v-model="approveNote" class="grow" :placeholder="noteDraft.hint('Lý do duyệt — VD: đã đọc REPORT + kịch bản cuối; đủ dữ liệu chuyển storyboard')" />
        <el-button type="success" :disabled="!approveNote.trim() || running || (st.fixPlanned && !st.fixDone)" @click="approve">
          ✔ Duyệt {{ st.fixDone ? 'draft-2' : 'draft-1' }}
        </el-button>
      </div>
    </div>

    <!-- ================= CAN THIỆP ================= -->
    <div v-if="st" class="card">
      <div class="row">
        <b>✋ Can thiệp của chủ dự án</b>
        <span class="muted">Ghi mọi lần bạn (a) nhắc lại yêu cầu, (b) thêm chỉ dẫn, (c) tự quyết thay, (d) sửa hướng. Lần bấm Dừng / chạm giới hạn chi phí / gói Claude chạm hạn mức được app tự ghi.</span>
      </div>
      <div v-if="st.interventions.length" class="interv">
        <div v-for="(x, i) in st.interventions" :key="i">• {{ x }}</div>
      </div>
      <div v-else class="muted" style="margin: 6px 0">Không có can thiệp sau tin nhắn khởi động.</div>
      <div class="row">
        <el-select v-model="intKind" style="width: 190px">
          <el-option label="(a) nhắc lại yêu cầu" value="a" />
          <el-option label="(b) thêm chỉ dẫn" value="b" />
          <el-option label="(c) tự quyết thay" value="c" />
          <el-option label="(d) sửa hướng đi" value="d" />
        </el-select>
        <el-input v-model="intText" class="grow" :placeholder="intDraft.hint('Nội dung + hậu quả lên kịch bản')" />
        <el-button :disabled="!intText.trim()" @click="addIntervention">Ghi</el-button>
      </div>
    </div>

    <!-- ================= FILE ================= -->
    <div v-if="st" class="card">
      <el-tabs v-model="docTab">
        <el-tab-pane :label="info.files.qc ? '📋 QC-REPORT.md' : '📋 QC-REPORT.md (chưa có)'" name="qc">
          <div v-if="info.files.qc" class="report">{{ info.files.qc }}</div>
          <div v-else class="muted" style="padding: 24px 0">Có sau bước QC (sau khi đóng băng draft-1).</div>
        </el-tab-pane>
        <el-tab-pane v-if="info.files.final" label="Báo cáo cuối" name="final">
          <div class="report">{{ info.files.final }}</div>
        </el-tab-pane>
        <el-tab-pane label="Kịch bản hiện hành" name="script">
          <el-input :model-value="info.files.script" class="mono" type="textarea" :rows="24" readonly placeholder="Chưa ghép" />
        </el-tab-pane>
        <el-tab-pane v-if="info.files.draft1" label="🧊 draft-1 (đóng băng)" name="draft1">
          <el-input :model-value="info.files.draft1" class="mono" type="textarea" :rows="24" readonly />
        </el-tab-pane>
        <el-tab-pane label="Nhân vật" name="characters">
          <el-input :model-value="info.files.characters" class="mono" type="textarea" :rows="24" readonly />
        </el-tab-pane>
        <el-tab-pane label="Thiết kế (00-intake, 01-story-design, 02-episode-plan)" name="plan">
          <el-input :model-value="info.files.plan" class="mono" type="textarea" :rows="24" readonly />
        </el-tab-pane>
        <el-tab-pane v-if="info.files.designQc" label="Kiểm thiết kế độc lập (qc/design-*)" name="designQc">
          <div class="report">{{ info.files.designQc }}</div>
        </el-tab-pane>
      </el-tabs>
      <div class="row" style="margin-top: 12px">
        <span class="muted">Chỉ đọc: draft-1 là bản đóng băng. Viết lại một tập: mở Claude Code ở engines/micro-drama và nói “viết lại tập N”.</span>
        <span class="grow"></span>
        <el-button @click="openFolder">📂 Mở thư mục</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import JobLog from './JobLog.vue'
import DraftNote from './DraftNote.vue'
import { ideaTab, useDraft } from '../drafts'

const props = defineProps({ id: String, project: Object, save: Function, ideaDraft: Object, targetDraft: Object })
const emit = defineEmits(['approved'])
const info = ref({ found: true, state: null, files: {}, job: null, runtime: [], formatIssues: {} })
const fc = ref(null)
const jobId = ref('')
const running = ref(false)
const fixing = ref(false)
const docTab = ref('qc')
const st = computed(() => info.value.state)
const locked = computed(() => !!st.value)

const src = ref(ideaTab[props.id] || 'manual')
watch(src, (v) => { ideaTab[props.id] = v })
const aiTopic = ref('')
const aiGenre = ref('Drama tình cảm / gia đình')
const tMin = ref(30)
const tSeg = ref(150)
const tg = ref(null)
async function calc() { tg.value = await api.get('/plan-target', { params: { minutes: tMin.value, segments: tSeg.value } }) }
async function applyTarget() {
  if (!tg.value) await calc()
  if (!await props.targetDraft.replace(`khoảng ${tMin.value} phút (≈ ${tg.value.segments} segment 15s của Omni)`, (t) => /^khoảng \d+ phút \(≈ \d+ segment 15s của Omni\)$/.test(t))) return
  props.project.writerScenes = tg.value.scenesRecommended
  await props.save()
  ElMessage.success(`Đã đặt TARGET_DURATION = ${tMin.value} phút và số cảnh = ${tg.value.scenesRecommended}`)
}
const aiTone = ref('')
const aiHook = ref('')
const ideas = ref([])
const competitorText = ref('')
const remixStrategy = ref('')
const remixResult = ref(null)
const busyIdea = ref(false)

const approveNote = ref('')
const intKind = ref('b')
const intText = ref('')

// các ô của tab AI gợi ý / Cải biên: giữ nháp chung một bản
const form = { competitorText, remixStrategy, aiGenre, aiTopic, aiTone, aiHook }
const formText = () => JSON.stringify(Object.fromEntries(Object.entries(form).map(([k, r]) => [k, r.value])))
const formEmpty = formText()
const formDraft = useDraft(props.id, 'idea-form', formText, (t) => { const o = JSON.parse(t); for (const k in form) form[k].value = o[k] ?? '' })
const noteDraft = useDraft(props.id, 'note', () => approveNote.value, (t) => { approveNote.value = t })
const intDraft = useDraft(props.id, 'intervention', () => intText.value, (t) => { intText.value = t })

const steps = computed(() => {
  const s = st.value
  if (!s) return []
  const n = s.episodes.length
  return [
    { label: 'Bước 0–4: thiết kế + kiểm thiết kế', done: !!s.dnaDesignAt || s.qcDone },
    { label: n ? `Bước 5–8: viết ${n} tập + QC + sửa` : 'Bước 5–8: viết tập + QC + sửa', done: s.qcDone },
    { label: 'Bước 9: xuất + REPORT', done: s.qcDone },
    { label: 'Đóng băng draft-1', done: !!s.frozenAt },
    { label: 'Duyệt', done: !!s.approvedAt },
  ]
})
const totalEst = computed(() => (info.value.runtime || []).reduce((a, r) => a + (r.est || 0), 0).toFixed(1))
const formatList = computed(() => Object.entries(info.value.formatIssues || {}).map(([id, issues]) => ({ id, issues })))
const rowClass = ({ row }) => (String(row.verdict).startsWith('OVER') ? 'over-row' : '')

async function load() {
  info.value = await api.get(`/projects/${props.id}/writer`)
  const j = info.value.job
  const alive = ['RUNNING', 'WAITING_USER'].includes(j?.status)
  if (j && (!jobId.value || (alive && j.id !== jobId.value))) { jobId.value = j.id; running.value = alive }
  if ((info.value.runtime || []).length) {
    try { fc.value = await api.get(`/projects/${props.id}/forecast`) } catch { fc.value = null }
  }
  if (info.value.state?.qcDone && docTab.value === 'qc' && !info.value.files.qc) docTab.value = 'script'
}

async function start(path) {
  await props.save()
  const j = await api.post(`/projects/${props.id}/writer/${path}`)
  jobId.value = j.id
  running.value = true
}
const run = () => { fixing.value = false; return start('run') }


async function reset() {
  await api.post(`/projects/${props.id}/writer/reset`)
  ElMessage.success('Đã cất thư mục cũ; có thể chạy lại với IDEA mới')
  jobId.value = ''
  await load()
}

async function approve() {
  info.value = await api.post(`/projects/${props.id}/writer/approve`, { note: approveNote.value })
  approveNote.value = ''
  if (props.project.mode !== 'WRITER') {
    const d = await api.get(`/projects/${props.id}`)
    if (d.bridgeJob) { jobId.value = d.bridgeJob.id; running.value = true }
    ElMessage.success('Đã duyệt — app đang chuyển kịch bản + nhân vật sang định dạng Omni')
  } else ElMessage.success('Đã duyệt kịch bản')
  emit('approved')
}

async function rebridge() {
  const j = await api.post(`/projects/${props.id}/bridge`)
  jobId.value = j.id
  running.value = true
}

async function addIntervention() {
  info.value = await api.post(`/projects/${props.id}/writer/intervention`, { kind: intKind.value, text: intText.value })
  intText.value = ''
}

// Lượt hỏi IDEA chạy nền ở server, kết quả ghi trên đĩa: rời tab, bị khóa rồi vào lại vẫn thấy
const ideaWait = ref('')
const ideaError = ref('')
let ideaTimer = null

async function loadIdeas() {
  clearTimeout(ideaTimer)
  let r
  try { r = await api.get(`/projects/${props.id}/idea`, { quiet: true }) } catch { ideaTimer = setTimeout(loadIdeas, 5000); return }
  ideas.value = r.ideas || []
  remixResult.value = r.remix || null
  ideaError.value = r.error
  busyIdea.value = r.running
  ideaWait.value = r.running ? r.stage || 'gợi ý IDEA' : ''
  if (r.running) ideaTimer = setTimeout(loadIdeas, 2000)
}

async function askIdea(path, body) {
  busyIdea.value = true
  try { await api.post(`/projects/${props.id}/idea/${path}`, body) } catch { busyIdea.value = false; return }
  await loadIdeas()
}
const brainstorm = () => askIdea('brainstorm', { genre: aiGenre.value, topic: aiTopic.value, tone: aiTone.value, hookType: aiHook.value })
const remix = () => askIdea('remix', { competitorText: competitorText.value, genre: aiGenre.value, strategy: remixStrategy.value })

async function saveIdea() {
  await props.save()
  ElMessage.success('Đã lưu IDEA')
}

async function useIdea(text) {
  // ý của Claude mà người dùng chưa sửa thì tab gợi ý vẫn còn: chỉ cất chữ người dùng gõ
  const fromClaude = (t) => ideas.value.some((i) => i.fullIdea === t) || remixResult.value?.remixedIdea === t
  if (!text || !await props.ideaDraft.replace(text, fromClaude)) return
  src.value = 'manual'
  await props.save()
  ElMessage.success('Đã đưa IDEA vào ô — đọc lại, sửa nếu cần rồi bấm ▶ Chạy MICRO_DRAMA')
}

async function onFinished() {
  await load()
  emit('approved') // cập nhật kịch bản/nhân vật của dự án sau cầu nối
}

/** một việc vừa bắt đầu / xong: chỉ lấy dữ liệu mới, các ô đang gõ giữ nguyên */
async function refresh() {
  await load()
  if (!locked.value) await loadIdeas()
}
defineExpose({ refresh })

async function openFolder() { await api.post(`/projects/${props.id}/open-folder`, { which: 'writer' }) }

onMounted(async () => {
  await Promise.all([load(), formDraft.load(formEmpty), noteDraft.load(''), intDraft.load('')])
  if (locked.value) return
  await loadIdeas()
  // mở lại app mà còn gợi ý chưa dùng (ô IDEA vẫn trống) thì mở đúng tab có gợi ý
  if (!ideaTab[props.id] && !props.project.writerIdea) src.value = ideas.value.length ? 'ai' : remixResult.value ? 'competitor' : 'manual'
})
onBeforeUnmount(() => clearTimeout(ideaTimer))
</script>

<style scoped>
.steps { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 4px; font-size: 13px; color: var(--muted); }
.steps .done { color: #16a34a; font-weight: 600; }
.warn-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #92400e; margin-top: 8px; }
.sub-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; margin-bottom: 8px; }
.idea-text { white-space: pre-wrap; font-size: 12.5px; background: #f1f5f9; padding: 6px 10px; border-radius: 4px; margin-top: 4px; max-height: 260px; overflow: auto; }
.approve-box { border-color: #86efac; }
.target-box { background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 8px; padding: 8px 12px; margin-top: 8px; font-size: 13px; }
.fc-box { background: #fdf6ea; border: 1px solid #f0d79a; border-radius: 6px; padding: 8px 12px; font-size: 13px; margin-top: 10px; line-height: 1.6; }
.ok { color: #15803d; font-size: 13px; }
.interv { font-size: 12.5px; margin: 8px 0; color: #334155; }
:deep(.over-row) { background: #fef2f2; }
</style>
