<template>
  <div v-if="!p" class="muted" style="padding: 24px">Đang tải…</div>
  <div v-else>
    <div class="row head">
      <div class="title">
        <h2>{{ p.name }}</h2>
        <div class="row tags">
          <el-tag effect="plain" round>{{ MODE[p.mode] }}</el-tag>
          <span v-if="p.mode !== 'WRITER'" class="eng-dot" :class="'eng-' + engine">{{ ENG_LABEL[engine] }} · {{ seconds }}s</span>
          <el-tag v-if="p.series" type="success" effect="plain" round>series: {{ p.series }}</el-tag>
          <el-tag v-if="d.running" type="warning" round><span class="live" style="display: inline-block; margin-right: 6px" />{{ d.running.kind }} · {{ d.running.stage }}</el-tag>
        </div>
      </div>
      <span class="grow"></span>
      <div class="cost"><span class="muted">Chi phí</span><b>${{ (d.cost || 0).toFixed(2) }}</b></div>
      <el-popconfirm title="Xóa dự án này (cả thư mục data/projects/…)? Phim trong engine và các file đã giao không bị xóa." @confirm="del">
        <template #reference><el-button type="danger" plain :disabled="!!d.running">Xóa</el-button></template>
      </el-popconfirm>
    </div>

    <div class="setup" :class="{ one: p.mode === 'WRITER' }">
      <div v-if="p.mode !== 'WRITER'" class="card">
        <div class="card-title">Nhánh video</div>
        <EnginePicker :model-value="engine" :seconds="seconds" :disabled="!!d.running"
                      :dur-locked="!!d.running || (engine !== 'OMNI' && !!p.film)"
                      :lock-hint="p.film ? 'Đã tạo phim — thời lượng bị khóa. Muốn đổi: “Chạy lại từ đầu” ở tab ③.' : ''"
                      @update:model-value="setEngine" @update:seconds="setSeconds" />
      </div>
      <div class="card">
        <div class="card-title">Thiết lập</div>
        <div class="row">
          <el-tooltip placement="bottom" :show-after="300" content="Ngày chạy: dự án nằm trong nhóm ngày này ở thanh bên. Đổi ngày = chuyển kịch bản sang ngày khác.">
            <el-date-picker v-model="p.day" type="date" value-format="YYYY-MM-DD" format="[Ngày] DD/MM/YYYY" :clearable="false" style="width: 170px" @change="saveAll" />
          </el-tooltip>
          <el-select v-model="p.mode" style="width: 210px" :disabled="!!d.running" @change="saveAll">
            <el-option v-for="(v, k) in MODE" :key="k" :label="v" :value="k" />
          </el-select>

          <el-popover placement="bottom-end" :width="420" trigger="click">
            <template #reference><el-button :type="(p.ruleIds || []).length ? 'default' : 'danger'">🛡 Quy chuẩn ({{ (p.ruleIds || []).length }})</el-button></template>
            <div class="muted" style="margin-bottom: 6px">Quy chế làm video — nạp vào MỌI bước viết / cầu nối / prompt. Người đọc QC độc lập không nhận (đúng RUN_PROMPT).</div>
            <el-checkbox-group v-model="p.ruleIds" @change="saveAll">
              <div v-for="r in rules" :key="r.id"><el-checkbox :value="r.id">{{ r.name }}</el-checkbox></div>
            </el-checkbox-group>
            <el-button size="small" style="margin-top: 8px" @click="rulesOpen = true">Sửa bộ luật…</el-button>
          </el-popover>
        </div>
        <div class="casting">
          <el-tooltip placement="bottom" :show-after="300" :width="380"
                      content="Bật: giữ đúng sắc tộc, màu da, kiểu tóc mà kịch bản / danh mục nhân vật ghi; quy chuẩn thị trường không nạp vào bước nào. Tắt: tạo hình theo quy chuẩn thị trường chọn bên cạnh (vd. Thị trường Mỹ → vai chính người Mỹ da trắng). Chọn trước khi viết / nhập kịch bản.">
            <el-switch v-model="castScript" active-text="Tạo hình theo kịch bản" :disabled="!!d.running" />
          </el-tooltip>
          <template v-if="!castScript">
            <span class="muted">→ theo quy chuẩn</span>
            <el-select :model-value="marketId" placeholder="Chọn thị trường" style="width: 260px" :disabled="!!d.running" @change="setMarket">
              <el-option v-for="r in markets" :key="r.id" :label="r.name" :value="r.id" />
            </el-select>
          </template>
          <span v-else class="muted">Sắc tộc / ngoại hình giữ đúng như kịch bản ghi.</span>
        </div>
        <div class="toggles">
          <el-tooltip v-if="p.mode !== 'WRITER'" placement="bottom" :show-after="300"
                      content="Duyệt kịch bản xong (hoặc nhập kịch bản có sẵn xong) thì tự chạy cầu nối rồi chạy luôn bước prompt (Omni / Seedance), tự xác nhận dự báo. Vẫn dừng khi Claude cần bạn quyết, chạm giới hạn chi phí hoặc hạn mức Claude.">
            <el-switch v-model="p.autoRun" active-text="Tự chạy hết" @change="saveAll" />
          </el-tooltip>
          <el-tooltip v-if="p.mode !== 'SCRIPT'" placement="bottom" :show-after="300"
                      content="Tự duyệt kịch bản theo quyết định QC của người đọc độc lập: “Đạt” → duyệt luôn; “Sửa cục bộ / Sửa cấu trúc” → tự chạy một vòng sửa rồi duyệt bản sau sửa; “Chưa đủ dữ liệu” → dừng chờ bạn.">
            <el-switch v-model="p.autoApprove" active-text="Tự duyệt" :disabled="p.fullAuto" @change="saveAll" />
          </el-tooltip>
          <el-tooltip v-if="p.mode !== 'WRITER'" placement="bottom" :show-after="300"
                      content="Kịch bản có sẵn phải khớp hoàn toàn: sau 2 vòng tự sửa mà prompt vẫn thiếu / lệch kịch bản thì dừng chờ bạn. Bật = vẫn giao, chỗ lệch ghi trong KIEM-TRA-DO-PHU.md (Tài liệu phụ).">
            <el-switch v-model="p.fidelityAccept" active-text="Giao dù còn lệch" @change="saveAll" />
          </el-tooltip>
          <el-tooltip placement="bottom" :show-after="300" :width="420">
            <template #content>
              <div style="max-width: 420px">
                Tối bấm, sáng có bộ giao. Bật = “Tự chạy hết” + “Tự duyệt”, và thêm:<br>
                • Claude hỏi → tự chọn phương án an toàn cho hình ảnh (giữ đúng kịch bản), ghi lại.<br>
                • QC chưa đạt → chạy vòng sửa rồi đi tiếp, đánh dấu đỏ trong báo cáo sáng.<br>
                • Hết hạn mức Claude → tự thử lại mỗi 30 phút (tối đa 8 giờ). Bước lặp / lỗi → tự chạy lại 2 lần.<br>
                • Chạm giới hạn chi phí → chạy tiếp khi còn “Ngân sách một đêm” (Cài đặt); không đặt thì dừng.<br>
                Sáng xem <b>BAO-CAO-SANG.md</b> (thư mục giao › Tài liệu phụ, và thư mục dự án).
              </div>
            </template>
            <el-switch v-model="p.fullAuto" active-text="Tự động hoàn toàn" :disabled="!!d.running && !p.fullAuto" @change="saveAll" />
          </el-tooltip>
        </div>
      </div>
    </div>

    <ProgressBar :id="id" @tab="(t) => (tab = t)" @changed="onProgress" />

    <el-tabs :key="panelKey" v-model="tab" @tab-change="onTab">
      <el-tab-pane v-if="p.mode !== 'SCRIPT'" label="① Kịch bản (MICRO_DRAMA)" name="writer">
        <WriterPanel :ref="keep" v-if="tab === 'writer'" :id="id" :project="p" :save="saveAll" :idea-draft="ideaDraft" :target-draft="targetDraft" @approved="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" :label="p.mode === 'SCRIPT' ? '② Kịch bản có sẵn' : '② Đầu vào Omni'" name="input">
        <ScriptInput v-if="tab === 'input'" :id="id" :project="p" :busy="!!d.running" :running="d.running" @changed="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" :label="engine === 'OMNI' ? '③ Prompt Omni' : '③ Prompt Seedance'" name="omni">
        <OmniPanel :ref="keep" v-if="tab === 'omni'" :id="id" :project="p" :save="saveAll" @changed="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" label="④ Giao & Render" name="render">
        <RenderBoard :ref="keep" v-if="tab === 'render'" :id="id" :project="p" :files="d.files" />
      </el-tab-pane>
      <el-tab-pane label="📣 Phát hành" name="release">
        <ReleasePanel :ref="keep" v-if="tab === 'release'" :id="id" :project="p" :save="saveAll" />
      </el-tab-pane>
      <el-tab-pane label="💰 Chi phí" name="cost">
        <CostPanel :ref="keep" v-if="tab === 'cost'" :id="id" />
      </el-tab-pane>
    </el-tabs>
    <RulesDialog v-model="rulesOpen" @saved="loadRules" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import api from '../api'
import WriterPanel from './WriterPanel.vue'
import ScriptInput from './ScriptInput.vue'
import OmniPanel from './OmniPanel.vue'
import RenderBoard from './RenderBoard.vue'
import CostPanel from './CostPanel.vue'
import ReleasePanel from './ReleasePanel.vue'
import RulesDialog from './RulesDialog.vue'
import ProgressBar from './ProgressBar.vue'
import EnginePicker from './EnginePicker.vue'
import { ElMessageBox } from 'element-plus'
import { useDraft } from '../drafts'

const props = defineProps({ id: String })
const emit = defineEmits(['changed', 'deleted'])
const MODE = { FULL: 'Trọn gói (KB all)', WRITER: 'Chỉ viết kịch bản', SCRIPT: 'Kịch bản có sẵn' }
const ENG_LABEL = { OMNI: 'Omni', SEEDANCE_888: 'Seedance 888API', SEEDANCE_HAPPYWAN: 'Seedance Happywan' }
const ENG_MAX = { OMNI: 15, SEEDANCE_888: 30, SEEDANCE_HAPPYWAN: 45 }
const d = ref({})
const p = ref(null)
const tab = ref('writer')
const ideaDraft = useDraft(props.id, 'idea', () => p.value?.writerIdea, (t) => { p.value.writerIdea = t })
const targetDraft = useDraft(props.id, 'target', () => p.value?.writerTarget, (t) => { p.value.writerTarget = t })
const rules = ref([])
const rulesOpen = ref(false)
const panelKey = ref(0)
const engine = computed(() => p.value?.videoEngine || 'OMNI')
const seconds = computed(() => engine.value === 'OMNI' ? (p.value.segmentSeconds || 15) : (p.value.clipSeconds || ENG_MAX[engine.value]))

async function setEngine(k) {
  if (p.value.film) {
    try {
      await ElMessageBox.confirm(`Dự án đã có phim ở nhánh ${ENG_LABEL[engine.value]}. Đổi sang ${ENG_LABEL[k]} = làm phim mới ở nhánh đó (phim cũ vẫn giữ trong engine, các file đã giao không bị xóa). Đổi?`,
        'Đổi nhánh video', { type: 'warning', confirmButtonText: 'Đổi nhánh', cancelButtonText: 'Thôi' })
    } catch { return }
  }
  p.value.videoEngine = k
  p.value.clipSeconds = k === 'OMNI' ? 0 : ENG_MAX[k]
  await saveAll()
  panelKey.value++
}
// tạo hình (14/12/2026): công tắc theo kịch bản / theo quy chuẩn thị trường; chọn thị trường ngay tại đây (không cần tích trước trong 🛡)
const markets = computed(() => rules.value.filter((r) => r.group === 'market'))
const marketId = computed(() => (p.value?.ruleIds || []).find((id) => markets.value.some((m) => m.id === id)) || '')
const castScript = computed({
  get: () => p.value?.casting === 'script',
  set: (v) => { p.value.casting = v ? 'script' : 'market'; saveAll() },
})
function setMarket(id) {
  const others = (p.value.ruleIds || []).filter((x) => !markets.value.some((m) => m.id === x))
  p.value.ruleIds = [...others, id]
  saveAll()
}
async function setSeconds(s) {
  if (engine.value === 'OMNI') p.value.segmentSeconds = s
  else p.value.clipSeconds = s
  await saveAll()
}

let panel = null // panel đang mở
const keep = (c) => { if (c) panel = c }
/** Thanh tiến độ báo một tác vụ vừa bắt đầu / kết thúc: panel tự tải lại dữ liệu, không dựng lại (người dùng có thể đang gõ trong đó). */
async function onProgress() {
  await reload()
  await panel?.refresh?.()
}

function firstTab() {
  const m = p.value.mode
  if (m === 'SCRIPT') return p.value.film ? 'omni' : 'input'
  if (m === 'FULL' && p.value.film) return p.value.omniStage === 'DONE' ? 'render' : 'omni'
  return 'writer'
}

let arriving = null // lần đầu còn đang tải nháp: chưa biết chữ trong ô là bản đã lưu hay vừa gõ, lượt tải sau phải chờ
async function reload() {
  const r = await api.get(`/projects/${props.id}`)
  await arriving
  d.value = r
  const prev = p.value
  const next = d.value.project
  const fresh = !prev || prev.id !== next.id
  const savedIdea = next.writerIdea, savedTarget = next.writerTarget
  if (!fresh && ideaDraft.dirty()) next.writerIdea = prev.writerIdea // đang gõ dở: tải lại dự án không được xóa chữ
  if (!fresh && targetDraft.dirty()) next.writerTarget = prev.writerTarget
  p.value = next
  if (!p.value.ruleIds) p.value.ruleIds = []
  if (!p.value.day && p.value.createdAt) { const t = new Date(p.value.createdAt); p.value.day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` }
  if (fresh) {
    const [id, t] = (localStorage.getItem('pam.tab') || '').split('|')
    tab.value = id === props.id && tabs().includes(t) ? t : firstTab()
    arriving = Promise.all([ideaDraft.load(savedIdea), targetDraft.load(savedTarget)])
    await arriving
  } else {
    if (next.writerIdea === savedIdea) ideaDraft.savedAs(savedIdea)
    if (next.writerTarget === savedTarget) targetDraft.savedAs(savedTarget)
  }
  emit('changed')
}

const tabs = () => ({ FULL: ['writer', 'input', 'omni', 'render', 'release', 'cost'], WRITER: ['writer', 'release', 'cost'], SCRIPT: ['input', 'omni', 'render', 'release', 'cost'] }[p.value.mode])

async function saveAll() {
  const idea = p.value.writerIdea, target = p.value.writerTarget
  const r = await api.put(`/projects/${props.id}`, {
    name: p.value.name, mode: p.value.mode, ...(p.value.day ? { day: p.value.day } : {}), ruleIds: p.value.ruleIds, series: p.value.series || '',
    writerIdea: p.value.writerIdea, writerTarget: p.value.writerTarget, writerScenes: p.value.writerScenes,
    promptStyle: p.value.promptStyle, segmentSeconds: p.value.segmentSeconds || 15, autoRun: !!p.value.autoRun, autoApprove: !!p.value.autoApprove,
    casting: p.value.casting || 'market', fullAuto: !!p.value.fullAuto, fidelityAccept: !!p.value.fidelityAccept, flowAfterOmni: p.value.flowAfterOmni !== false,
    videoEngine: p.value.videoEngine || 'OMNI', ...(engine.value !== 'OMNI' ? { clipSeconds: p.value.clipSeconds || ENG_MAX[engine.value] } : {}),
  })
  ideaDraft.savedAs(idea)
  targetDraft.savedAs(target)
  if (r.project) Object.assign(p.value, { autoRun: r.project.autoRun, autoApprove: r.project.autoApprove, film: r.project.film, omniStage: r.project.omniStage, clipSeconds: r.project.clipSeconds })
  d.value = r
  Object.assign(p.value, { updatedAt: r.project.updatedAt })
  if (!tabs().includes(tab.value)) tab.value = tabs()[0]
  emit('changed')
}

async function loadRules() { rules.value = await api.get('/rules') }
async function del() { await api.delete(`/projects/${props.id}`); emit('deleted') }
function onTab() { api.get(`/projects/${props.id}`).then((r) => { d.value = r }) }

watch(tab, (t) => localStorage.setItem('pam.tab', props.id + '|' + t))
watch(() => props.id, async () => { p.value = null; await reload() })
onMounted(async () => { await Promise.all([reload(), loadRules()]) })
</script>

<style scoped>
.head { margin-bottom: 14px; align-items: flex-end; }
.title h2 { margin: 0 0 6px; font-size: 24px; }
.tags { gap: 6px; }
.tags .el-tag { height: auto; min-height: 24px; max-width: 100%; white-space: normal; line-height: 1.5; }
.tags .eng-dot { font-size: 11.5px; padding: 2px 8px; line-height: 18px; border-radius: 999px; font-weight: 600; }
.cost { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.1; margin-right: 4px; }
.cost b { font-family: var(--font-display); font-size: 20px; font-variant-numeric: tabular-nums; }
.setup { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 14px; }
.setup.one { grid-template-columns: 1fr; }
.setup .card { margin-bottom: 14px; }
.casting { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.toggles { display: flex; flex-wrap: wrap; gap: 10px 20px; margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--line); }
@media (max-width: 1200px) { .setup { grid-template-columns: 1fr; } }
</style>
