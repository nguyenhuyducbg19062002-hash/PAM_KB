<template>
  <div>
    <div class="card">
      <div class="row">
        <b>📦 {{ (project.videoEngine || 'OMNI') === 'OMNI' ? 'Bộ 6 file' : 'File Excel Seedance' }}</b>
        <span class="muted grow">{{ project.deliveredTo || 'Chưa giao — chạy bước prompt (tab ③) tới DONE.' }}</span>
        <el-button v-if="project.deliveredTo" size="small" @click="open">📂 Mở thư mục giao</el-button>
      </div>
      <div v-if="files.length" class="row" style="margin-top: 8px">
        <a v-for="f in files" :key="f.name" class="file" :href="`/api/projects/${id}/files/${encodeURIComponent(f.name)}`">
          ⬇ {{ f.name }} <span class="muted">({{ Math.round(f.size / 1024) }} KB)</span></a>
      </div>
      <div class="muted" style="margin-top: 8px">Việc còn lại ngoài app: tạo ảnh tham chiếu theo <code>reference-prompts</code>, gắn ảnh theo thẻ
        <code>@CHAR-/@LOC-/@PROP-</code> (cột Reference IDs), render từng segment video drama trên <b>Google Flow</b>, tạo giọng theo <code>voice-overlay.xlsx</code>.</div>
    </div>

    <div v-if="sf.lines" class="card">
      <div class="row">
        <b>🗣 Kiểm thời lượng thoại</b>
        <span class="muted">{{ sf.lines }} câu · {{ sf.segments }} segment · ước {{ sf.wps }} từ/giây + trễ mở miệng sau mỗi lần cắt + ngắt câu (engine chỉ tính 2,6 từ/giây) · không tốn token</span>
        <span class="grow"></span>
        <el-button size="small" @click="loadSf">↻ Kiểm lại</el-button>
      </div>
      <div class="kpis">
        <div><div class="big" :class="{ bad: sf.end }">{{ sf.end }}</div><div class="muted">câu dễ bị <b>cắt cụt cuối clip</b></div></div>
        <div><div class="big" :class="{ warnc: sf.time }">{{ sf.time }}</div><div class="muted">câu <b>tràn sang shot sau</b> (&gt;1 s)</div></div>
        <div><div class="big" :class="{ warnc: sf.phone }">{{ sf.phone }}</div><div class="muted">segment giọng điện thoại + người trên hình cùng nói</div></div>
      </div>
      <div v-if="!sf.issues.length" class="muted">✅ Mọi câu thoại đủ thời gian trong shot của nó.</div>
      <template v-else>
        <div class="muted" style="margin-bottom: 6px">Khi render các segment dưới đây: nghe kỹ chữ cuối; nếu bị cụt thì tăng thời lượng segment hoặc bỏ bớt chỉ dẫn
          ngắt nghỉ / kéo dài của câu đó rồi render lại. Giọng điện thoại: kiểm giọng người trên hình có bị nghẹt theo không.
          Báo cáo đầy đủ: <code>Kiểm tra/KIEM-TRA-THOAI.md</code> / <code>.csv</code> trong thư mục giao.</div>
        <el-radio-group v-model="sfKind" size="small" style="margin-bottom: 6px">
          <el-radio-button value="END">Cắt cuối clip</el-radio-button>
          <el-radio-button value="TIME">Tràn shot</el-radio-button>
          <el-radio-button value="PHONE">Giọng điện thoại</el-radio-button>
        </el-radio-group>
        <el-table :data="sfRows" size="small" max-height="360">
          <el-table-column prop="segment" label="Segment" width="80" />
          <el-table-column prop="scene" label="Cảnh" width="100" />
          <el-table-column v-if="sfKind !== 'PHONE'" prop="shot" label="Giây" width="90" />
          <el-table-column v-if="sfKind !== 'PHONE'" label="Có / cần" width="100">
            <template #default="{ row }">{{ row.seconds }}s / <b>{{ row.needed }}s</b></template>
          </el-table-column>
          <el-table-column prop="speaker" :label="sfKind === 'PHONE' ? 'Người nói trên hình' : 'Người nói'" width="140" />
          <el-table-column v-if="sfKind !== 'PHONE'" prop="text" label="Câu" min-width="260" />
        </el-table>
      </template>
    </div>

    <div class="card">
      <div class="row">
        <b>🎞 Bảng render</b>
        <span class="muted">Ghi kết quả render từng segment để đo tỷ lệ render lại, lỗi hay gặp và chi phí / phút phim.</span>
        <span class="grow"></span>
        <el-button v-if="project.deliveredTo" size="small" @click="init">↻ Lập lại từ all-video-prompts.xlsx</el-button>
      </div>
      <div v-if="!st.ready" class="muted" style="padding: 20px 0">Chưa có — bảng được lập tự động khi bước prompt giao file (Omni: 6 file · Seedance: Excel prompt video).</div>
      <template v-else>
        <div class="kpis">
          <div><div class="big">{{ st.okSegments }}/{{ st.segments }}</div><div class="muted">segment đã đạt</div></div>
          <div><div class="big">{{ st.okMinutes.toFixed(1) }}/{{ st.totalMinutes.toFixed(1) }}</div><div class="muted">phút đã đạt</div></div>
          <div><div class="big">{{ st.attempts }}</div><div class="muted">lần render</div></div>
          <div><div class="big">{{ st.retryRate == null ? '—' : Math.round(st.retryRate * 100) + '%' }}</div><div class="muted">render thừa / segment đạt</div></div>
          <div><div class="big">{{ st.credits }}</div><div class="muted">credit{{ st.creditUsd ? ` ≈ $${st.renderUsd.toFixed(2)}` : ' (nhập giá ở Cài đặt)' }}</div></div>
        </div>
        <div v-if="st.promptChanged" class="warn-box">⚠ {{ st.promptChanged }} segment có prompt đã đổi sau lần render trước — clip cũ không còn khớp, cần render lại.</div>

        <div v-if="rd.ready" class="check-box" :class="{ ok: !rd.missing.length && !rd.rejected?.length }">
          <div class="row">
            <b>🔎 Kiểm trước khi render</b>
            <span class="muted">ảnh reference trong <code>{{ rd.imageDir }}</code> (tên file = ID, vd. <code>CHAR-LEO-1.jpg</code>) · không tốn token</span>
            <span class="grow"></span>
            <el-button size="small" @click="load">↻ Kiểm lại</el-button>
          </div>
          <div style="margin-top: 6px">
            <template v-if="!rd.seedance">Ảnh có: <b>{{ rd.declaredHave }}/{{ rd.declared }}</b> · </template>
            Đủ ảnh: <b>{{ rd.readySegments }}/{{ rd.segments }} {{ unit }}</b>
            <span v-if="rd.readyUnchecked" class="muted"> ({{ rd.readyUnchecked }} {{ unit }} có ảnh góc quay chưa kiểm)</span> ·
            đủ ảnh mà chưa render: <b>{{ rd.readyNotRendered }}</b>
          </div>
          <div v-if="rd.missing.length || rd.rejected?.length" style="margin-top: 4px">
            Còn <template v-if="rd.missing.length"><b>{{ rd.missing.length }}</b> ảnh cần tạo</template><template v-if="rd.missing.length && rd.rejected?.length">, </template><template v-if="rd.rejected?.length"><b>{{ rd.rejected.length }}</b> ảnh cần tạo lại</template>.
            <template v-if="rd.seedance">Bước tiếp: mở Studio Tool → tạo các ảnh này → bấm <b>Chạy lại</b> ở bước prompt (có gọi Claude kiểm ảnh mới, tốn phí nhỏ).</template>
            <span v-if="rd.seedance && !rd.readySegments && !rd.rejected?.length" class="muted"> Lần đầu chưa có ảnh là bình thường: ảnh được tạo ở bước sau.</span>
          </div>
          <div v-if="rd.missing.length" class="muted" style="margin-top: 4px">
            Thiếu ảnh (ưu tiên tạo trước — số {{ unit }} đang chờ):
            <span v-for="x in rd.missing.slice(0, 20)" :key="x.ref" class="pill">{{ x.ref }} · {{ x.segments }}</span>
            <span v-if="rd.missing.length > 20"> … +{{ rd.missing.length - 20 }}</span>
          </div>
          <div v-if="rd.rejected?.length" class="muted" style="margin-top: 4px">
            Ảnh sai, cần tạo lại (đã chuyển vào <code>_loi</code>, rê chuột xem lý do):
            <el-tooltip v-for="x in rd.rejected" :key="x.ref" :content="x.reason || 'không ghi lý do'" placement="top"><span class="pill bad">{{ x.ref }}</span></el-tooltip>
          </div>
          <div v-if="rd.unchecked?.length" class="muted" style="margin-top: 4px">
            Chưa kiểm góc máy (sẽ kiểm ở lần Chạy lại):
            <span v-for="x in rd.unchecked" :key="x" class="pill">{{ x }}</span>
          </div>
          <div v-if="!rd.missing.length && !rd.rejected?.length" class="muted" style="margin-top: 4px">✅ Mọi {{ unit }} đã đủ ảnh reference.</div>
        </div>

        <div class="bulk">
          <DraftNote :draft="bulkDraft" />
          <el-input v-model="bulk" type="textarea" :rows="3" class="mono"
            :placeholder="bulkDraft.loading.value ? 'Đang tải…' : BULK_HINT" />
          <el-button type="primary" :disabled="!bulk.trim()" @click="sendBulk">Ghi</el-button>
        </div>
        <div v-if="unparsed.length" class="warn-box">Không hiểu các dòng: {{ unparsed.join(' · ') }}</div>

        <div class="row" style="margin: 10px 0 6px">
          <el-radio-group v-model="filter" size="small">
            <el-radio-button value="">Tất cả</el-radio-button>
            <el-radio-button value="todo">Chưa render ({{ st.status.todo || 0 }})</el-radio-button>
            <el-radio-button value="retry">Cần lại ({{ st.status.retry || 0 }})</el-radio-button>
            <el-radio-button value="blocked">Bị chặn ({{ st.status.blocked || 0 }})</el-radio-button>
            <el-radio-button value="ok">Đạt ({{ st.status.ok || 0 }})</el-radio-button>
          </el-radio-group>
        </div>
        <el-table :data="rows" size="small" height="420" border>
          <el-table-column prop="n" label="#" width="60" />
          <el-table-column label="Trạng thái" width="110">
            <template #default="{ row }"><el-tag size="small" :type="TAG[row.status]">{{ LABEL[row.status] }}</el-tag>
              <span v-if="row.promptChanged" title="prompt đã đổi"> ⚠</span></template>
          </el-table-column>
          <el-table-column prop="seconds" label="Giây" width="60" />
          <el-table-column label="Reference" min-width="170"><template #default="{ row }">{{ row.refs.join(', ') }}</template></el-table-column>
          <el-table-column prop="summary" label="Tóm tắt" min-width="260" show-overflow-tooltip />
          <el-table-column label="Lần" width="60"><template #default="{ row }">{{ row.attempts.length }}</template></el-table-column>
          <el-table-column label="Ghi" width="190">
            <template #default="{ row }">
              <el-button size="small" type="success" plain @click="mark(row, 'ok')">Đạt</el-button>
              <el-button size="small" type="warning" plain @click="mark(row, 'retry')">Lại</el-button>
              <el-button size="small" type="danger" plain @click="mark(row, 'refused')">Chặn</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="row" style="align-items: flex-start; margin-top: 12px">
          <div class="grow">
            <b>Lỗi hay gặp</b>
            <div v-if="!Object.keys(st.errors).length" class="muted">Chưa có.</div>
            <div v-for="(n, e) in st.errors" :key="e" class="muted">• {{ e }}: <b>{{ n }}</b></div>
          </div>
          <div class="grow">
            <b>Ảnh reference hay đi kèm lỗi</b>
            <div v-if="!st.refs.length" class="muted">Chưa có.</div>
            <div v-for="r in st.refs.slice(0, 10)" :key="r.ref" class="muted">• {{ r.ref }}: {{ r.failed }}/{{ r.attempts }} lần hỏng</div>
          </div>
        </div>
      </template>
    </div>
    <el-dialog v-model="noteFor.open" :title="`Segment ${noteFor.n}: ${noteFor.result === 'retry' ? 'cần làm lại' : 'bị chặn'}`" width="min(460px, 94vw)" append-to-body :close-on-click-modal="false" :close-on-press-escape="false" @focus="noteBox?.focus()">
      <DraftNote :draft="noteDraft" />
      <el-input ref="noteBox" v-model="noteFor.text" type="textarea" :rows="3" placeholder="Lỗi / ghi chú (vd. PROMINENT_PEOPLE_FILTER_FAILED, mặt lệch, tay sai)" />
      <template #footer>
        <el-button @click="noteFor.open = false">Hủy</el-button>
        <el-button type="primary" :loading="sending" @click="sendNote">Ghi</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import DraftNote from './DraftNote.vue'
import { useDraft } from '../drafts'

const props = defineProps({ id: String, project: Object, files: { type: Array, default: () => [] } })
const ledger = ref(null)
const st = ref({ ready: false })
const filter = ref('')
const bulk = ref('')
const bulkDraft = useDraft(props.id, 'bulk', () => bulk.value, (t) => { bulk.value = t })
const BULK_HINT = 'Ghi nhanh, mỗi dòng: <số> [-<số>] <ok|lại|chặn> [lỗi / ghi chú] [credit]\nVD:  1-12 ok 20\n13 chặn PROMINENT_PEOPLE_FILTER_FAILED\n14 lại mặt lệch so với ref 20'
const unparsed = ref([])
const TAG = { todo: 'info', ok: 'success', retry: 'warning', blocked: 'danger' }
const LABEL = { todo: 'Chưa', ok: 'Đạt', retry: 'Cần lại', blocked: 'Bị chặn' }

const rows = computed(() => (ledger.value?.segments || []).filter((s) => !filter.value || s.status === filter.value))

const rd = ref({ ready: false, missing: [] })
function apply(r) { ledger.value = r.ledger; st.value = r.stats; if (r.readiness) rd.value = { ...r.readiness, seedance: !!r.seedance } }
const unit = computed(() => (rd.value.seedance ? 'clip' : 'segment'))
async function load() { apply(await api.get(`/projects/${props.id}/renders`)); loadSf() }

const sf = ref({ lines: 0, issues: [] })
const sfKind = ref('END')
const sfRows = computed(() => sf.value.issues.filter((i) => i.kind === sfKind.value))
async function loadSf() {
  try {
    sf.value = await api.get(`/projects/${props.id}/speech-fit`)
    if (!sf.value.end) sfKind.value = sf.value.time ? 'TIME' : 'PHONE'
  } catch { /* chưa có phim trong engine */ }
}
async function init() { apply(await api.post(`/projects/${props.id}/renders/init`)); ElMessage.success('Đã lập lại bảng (giữ kết quả của segment có prompt không đổi)') }

// hộp ghi lỗi của một segment; chữ trong hộp cũng là nháp: bị khóa hay app tắt thì vào lại hộp mở ra như cũ
const noteFor = ref({ open: false, n: 0, result: '', text: '' })
const noteDraft = useDraft(props.id, 'render-note', () => (noteFor.value.open && noteFor.value.text ? JSON.stringify({ n: noteFor.value.n, result: noteFor.value.result, text: noteFor.value.text }) : ''),
  (t) => { noteFor.value = t ? { open: true, ...JSON.parse(t) } : { open: false, n: 0, result: '', text: '' } })
const sending = ref(false)
const noteBox = ref(null) // el-dialog mở ra thì giữ con trỏ ở khung hộp: chuyển ngay vào ô, bấm xong là gõ được

async function mark(row, result, error = '') {
  if (result !== 'ok' && !noteFor.value.open) { noteFor.value = { open: true, n: row.n, result, text: '' }; return }
  apply(await api.post(`/projects/${props.id}/renders/${row.n}`, { result, error, note: error, credits: 0 }))
}
async function sendNote() {
  const { n, result, text } = noteFor.value
  sending.value = true
  try {
    await mark({ n }, result, text.trim())
    noteFor.value.open = false // chỉ đóng khi đã ghi được
  } finally { sending.value = false }
}

async function sendBulk() {
  const r = await api.post(`/projects/${props.id}/renders-bulk`, { text: bulk.value })
  apply(r)
  unparsed.value = r.unparsed || []
  ElMessage.success(`Đã ghi ${r.recorded} segment`)
  if (!unparsed.value.length) bulk.value = ''
}

async function open() { await api.post(`/projects/${props.id}/open-folder`, { which: 'output' }) }

onMounted(() => { load(); bulkDraft.load(''); noteDraft.load('') })
defineExpose({ refresh: load })
</script>

<style scoped>
.file { font-size: 13px; text-decoration: none; color: var(--accent); background: #fbf3ea; padding: 4px 10px; border-radius: 6px; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 10px 0; }
.kpis > div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
.big { font-size: 20px; font-weight: 700; }
.big.bad { color: #dc2626; }
.big.warnc { color: #d97706; }
.bulk { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; margin-top: 10px; }
.check-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 8px 12px; font-size: 13px; margin-top: 10px; }
.check-box.ok { background: #f0fdf4; border-color: #86efac; }
.pill.bad { border-color: #fca5a5; color: #b91c1c; }
.pill { display: inline-block; background: #fff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 0 6px; margin: 2px 4px 0 0; font-family: Consolas, monospace; font-size: 12px; }
.warn-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #92400e; margin-top: 8px; }
</style>
