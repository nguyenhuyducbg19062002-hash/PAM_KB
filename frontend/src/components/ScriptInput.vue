<template>
  <div>
    <div class="card">
      <div class="row"><b>📄 Nhập kịch bản Drama có sẵn — 1 file gộp (hoặc thư mục)</b></div>
      <div class="ok-box" style="margin-top: 6px">
        🔒 <b>Giữ nguyên 100% câu thoại gốc:</b> kịch bản có thoại nào thì giữ và chạy đúng nguyên văn thoại đó (không sửa, không viết lại lời thoại).
        App kiểm bằng máy trước khi giao: câu nào khác kịch bản thì không giao và báo trong <code>Kiểm tra/KIEM-TRA-KHOA-THOAI.md</code>.
        Chạy xong xuất bộ 6 file để tạo ảnh tham chiếu và render video trực tiếp trên <b>Google Flow</b>.
      </div>
      <div class="muted" style="margin-top: 4px">
        <b>1 file gộp</b> (.md/.txt) gồm 3 phần, mỗi phần mở đầu bằng một dòng đánh dấu:
        <code>===== IDEA =====</code> · <code>===== KỊCH BẢN =====</code> · <code>===== NHÂN VẬT =====</code> (IDEA có thể để trống).
        Hoặc chọn <b>thư mục</b> có <code>input.md</code> + kịch bản <code>.md</code> + <code>characters.md</code> (vd. KỊCH BẢN CHỊ HÀ\IDEA 22).
        <br><b>Bộ biên kịch Word + Excel</b>: chọn thư mục (hoặc file .docx) có đúng 1 file kịch bản <code>.docx</code>
        (TẬP / CẢNH, mã <code>@CHAR-…</code> <code>@LOC-…</code>) và 1 file danh mục <code>.xlsx</code> (nhân vật, trang phục, địa điểm, phân bổ theo tập).
        Thoại giữ nguyên chữ; phần tiếng Việt được Claude dịch sang tiếng Anh, mỗi tập một lượt (~15–25 phút cho 15 tập).
      </div>
      <div class="row" style="margin-top: 8px">
        <el-button type="success" plain :disabled="busy || picking" @click="pick('file')">📄 Chọn file gộp…</el-button>
        <el-button plain :disabled="busy || picking" @click="pick('folder')">📁 Chọn thư mục…</el-button>
        <el-input v-model="folder" :disabled="busy" placeholder="…hoặc dán đường dẫn file / thư mục rồi Enter" style="flex: 1" @change="scanPath" />
        <el-popconfirm title="Ghi đè kịch bản + nhân vật trong input/ bằng bản chuyển từ nguồn này? (Claude viết lại characters.md theo định dạng Omni — 1–3 lượt; file gốc không bị sửa)" @confirm="importFolder">
          <template #reference><el-button type="primary" :loading="importing || running?.kind === 'bridge'" :disabled="busy || importing || !found">⬇ Nhập + chuyển sang dạng Omni</el-button></template>
        </el-popconfirm>
      </div>
      <div v-if="running" class="run-box" style="margin-top: 8px">
        ⏳ Đang chạy <b>{{ running.kind === 'bridge' ? 'cầu nối (nhập kịch bản)' : running.kind }}</b>: {{ running.stage || '…' }}
        <template v-if="running.kind === 'bridge'"> — {{ found?.kind === 'kb' ? 'Claude đang dịch danh mục và từng tập (thoại giữ nguyên), khoảng 1–2 phút mỗi tập.' : 'Claude đang viết lại hồ sơ nhân vật, thường mất 2–5 phút.' }}</template>
        Chờ xong rồi mới bấm tiếp (hoặc bấm Dừng ở thanh trên). Tiến độ chi tiết ở nhật ký tác vụ.
      </div>
      <div v-if="found" class="ok-box" style="margin-top: 6px">Nhận được: {{ found.describe }}
        <ul v-if="found.warnings?.length" style="margin: 4px 0 0; padding-left: 18px">
          <li v-for="(w, i) in found.warnings" :key="i">{{ w }}</li>
        </ul>
      </div>
      <div v-if="scanErr" class="warn-box" style="margin-top: 6px">{{ scanErr }}</div>
      <div class="row" style="margin-top: 10px">
        <b style="white-space: nowrap">💾 Thư mục lưu kết quả</b>
        <el-input v-model="deliverDir" :disabled="busy" placeholder="Để trống = mặc định (xem bên dưới)" style="flex: 1" @change="saveDeliverDir" />
        <el-button :disabled="busy || picking" @click="pickDeliver">Chọn…</el-button>
        <el-button v-if="deliverDir" :disabled="busy" @click="deliverDir = ''; saveDeliverDir()">Dùng mặc định</el-button>
      </div>
      <div class="muted" style="margin-top: 4px">
        File kết quả sẽ lưu vào: <code>{{ deliverDest || '…' }}</code>
        <template v-if="!deliverDir"> — mặc định: nhập từ thư mục IDEA thì tạo <code>KET QUA PAM - &lt;tên dự án&gt;</code> ngay trong thư mục đó; không thì theo ⚙ Cài đặt.</template>
      </div>
      <div class="muted" style="margin-top: 4px">
        Thoại <code>**TÊN** (ghi chú) "lời"</code> được đổi bằng code (không đổi chữ); hồ sơ nhân vật được viết lại thành <code>## TÊN — TUỔI</code> + Id/Aliases/Visual/Voice; kiểm bằng bộ đọc của Omni.
        Bản chép nguyên + bản gộp <code>TAT-CA-GOP.md</code> ở <code>input/imported/</code>.
        <el-button link type="primary" @click="showCombined">Xem file gộp của dự án này</el-button>
      </div>
      <el-dialog v-model="combinedOpen" title="File gộp (IDEA + kịch bản + nhân vật hiện tại)" width="80%">
        <el-input :model-value="combined" class="mono" type="textarea" :rows="24" readonly />
        <template #footer><el-button type="primary" @click="copyCombined">📋 Chép</el-button></template>
      </el-dialog>
    </div>

    <div class="card">
      <p class="muted" style="margin-top: 0">
        {{ project.mode === 'SCRIPT'
          ? 'Kịch bản + danh sách nhân vật có sẵn → kiểm bằng bộ đọc của ' + seedName + ' (không tốn token) → sang tab “③ Prompt ' + (seedName === 'Omni' ? 'Omni' : 'Seedance') + '”.'
          : 'Đầu vào của bước Omni (input/). Chế độ Trọn gói: cầu nối tự ghi vào đây sau khi bạn Duyệt; có thể sửa tay trước khi chạy Omni.' }}
        Định dạng: <code>tools/INPUT-FORMAT.md</code> của engine — thoại dạng <code>**TÊN (ghi chú):** lời</code>;
        nhân vật <code>## TÊN — TUỔI</code> + <code>Id / Aliases / Visual / Voice</code>.
      </p>
      <div v-if="d.bridgeReport" class="ok-box">Cầu nối Writer → Omni đã chạy — xem <code>bridge-report.md</code> bên dưới. Duyệt các dòng có “(proposed)” trong nhân vật trước khi chạy Omni.</div>
      <el-tabs v-model="tab">
        <el-tab-pane label="Kịch bản (final script.md)" name="script">
          <DraftNote v-if="!busy" :draft="scriptDraft" :save="saveDocs" />
          <el-input v-model="d.script" class="mono" type="textarea" :rows="22" :disabled="busy" :placeholder="scriptDraft.hint('Dán toàn bộ kịch bản (tiếng Anh; tiếng khác thì engine dịch ở STAGE TRANSLATE)')" />
        </el-tab-pane>
        <el-tab-pane label="Nhân vật (characters.md)" name="chars">
          <DraftNote v-if="!busy" :draft="charsDraft" :save="saveDocs" />
          <el-input v-model="d.characters" class="mono" type="textarea" :rows="22" :disabled="busy" :placeholder="charsDraft.hint()" />
        </el-tab-pane>
        <el-tab-pane v-if="d.bridgeReport" label="bridge-report.md" name="bridge">
          <div class="report">{{ d.bridgeReport }}</div>
        </el-tab-pane>
      </el-tabs>
      <div class="row" style="margin-top: 10px">
        <el-button :disabled="busy" @click="saveDocs">💾 Lưu</el-button>
        <el-popconfirm title="Đổi các dòng thoại dạng Writer **TÊN** (ghi chú) &quot;lời&quot; sang dạng Omni **TÊN (ghi chú):** lời? (bằng code, không đổi chữ thoại)" @confirm="convert">
          <template #reference><el-button :disabled="busy">🔁 Đổi định dạng thoại Writer → Omni</el-button></template>
        </el-popconfirm>
        <el-button type="primary" :loading="checking" :disabled="busy" @click="check">🔍 Kiểm bằng bộ đọc của {{ seedName }}</el-button>
        <span class="grow"></span>
        <el-button @click="openInput">📂 Thư mục input</el-button>
      </div>
      <div v-if="busy" class="muted" style="margin-top: 6px">Dự án đang có tác vụ chạy — chỉ xem.</div>
      <div v-if="checkOut" :class="checkOut.ok ? 'ok-box' : 'warn-box'" style="margin-top: 10px">
        <b>{{ checkOut.ok ? '✅ Bộ đọc của ' + seedName + ' đọc được' : '❌ Bộ đọc của ' + seedName + ' báo lỗi — sửa theo thông báo bên dưới' + (seedName === 'Omni' ? ' (hoặc để engine giao Claude sửa ở STAGE INPUT)' : '') }}</b>
        <pre class="pre">{{ checkOut.output }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch , computed } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import DraftNote from './DraftNote.vue'
import { useDraft } from '../drafts'

const props = defineProps({ id: String, project: Object, busy: Boolean, running: Object })
const seedName = computed(() => ((props.project.videoEngine || 'OMNI') === 'OMNI' ? 'Omni' : 'Seedance'))
const importing = ref(false)
const emit = defineEmits(['changed'])
const d = ref({ script: '', characters: '', bridgeReport: '' })
const tab = ref('script')
const scriptDraft = useDraft(props.id, 'script', () => d.value.script, (t) => { d.value.script = t })
const charsDraft = useDraft(props.id, 'characters', () => d.value.characters, (t) => { d.value.characters = t })
const checkOut = ref(null)
const checking = ref(false)

const deliverDir = ref('')
const deliverDest = ref('')

async function load() {
  scriptDraft.flush() // chữ vừa gõ phải vào nháp trước khi nội dung đã lưu thế chỗ
  charsDraft.flush()
  const r = await api.get(`/projects/${props.id}`)
  // giữ chữ đang gõ dở, kể cả chữ gõ trước khi tải xong lần đầu
  const shown = (draft, k) => (draft.keeps(r[k]) || (draft.loading.value && d.value[k]) ? d.value[k] : r[k])
  d.value = { script: shown(scriptDraft, 'script'), characters: shown(charsDraft, 'characters'), bridgeReport: r.bridgeReport }
  deliverDir.value = r.project?.deliverDir || ''
  deliverDest.value = r.deliverDest || ''
  await Promise.all([scriptDraft.load(r.script), charsDraft.load(r.characters)])
  if (charsDraft.note.value && !scriptDraft.note.value) tab.value = 'chars' // mở đúng ô đang soạn dở
}

async function saveDeliverDir() {
  const r = await api.put(`/projects/${props.id}`, { deliverDir: deliverDir.value.trim() })
  deliverDest.value = r.deliverDest || ''
  ElMessage.success('Đã lưu thư mục lưu kết quả')
}

async function pickDeliver() {
  picking.value = true
  try {
    const r = await api.post('/settings/choose-folder', { current: deliverDir.value || deliverDest.value }, { timeout: 0 })
    if (r.path) { deliverDir.value = r.path; await saveDeliverDir() }
  } finally { picking.value = false }
}

async function saveDocs() {
  const { script, characters } = d.value
  await api.put(`/projects/${props.id}`, { script, characters })
  scriptDraft.savedAs(script)
  charsDraft.savedAs(characters)
  ElMessage.success('Đã lưu input/')
  emit('changed')
}

async function convert() {
  await saveDocs()
  const r = await api.post(`/projects/${props.id}/input/convert-dialogue`)
  d.value.script = r.script
  scriptDraft.savedAs(r.script)
  ElMessage.success(`Đã đổi ${r.converted} dòng thoại · người nói: ${(r.speakers || []).join(', ')}`)
}

async function check() {
  checking.value = true
  try {
    await saveDocs()
    checkOut.value = await api.post(`/projects/${props.id}/input/check`, {}, { timeout: 180000 })
  } finally { checking.value = false }
}

// nguồn nhập: hộp chọn của Windows (chạy nền sẵn → mở ngay, nổi trên cửa sổ app; có đường dẫn thật để lưu kết quả cạnh IDEA)
const folder = ref('')
const found = ref(null)
const scanErr = ref('')
const combinedOpen = ref(false)
const combined = ref('')
const picked = ref(null) // (dự phòng) { files: [{name, text}], label }
const picking = ref(false)

async function pick(kind) {
  picking.value = true
  try {
    const r = await api.post(kind === 'file' ? '/settings/choose-file' : '/settings/choose-folder', { current: folder.value }, { timeout: 0 })
    if (r.path) { folder.value = r.path; await scanPath() }
  } finally { picking.value = false }
}

async function scanPath() {
  picked.value = null
  await scan()
}

function source() {
  return picked.value ? { files: picked.value.files, label: picked.value.label } : { folder: folder.value.trim() }
}

async function scan() {
  found.value = null
  scanErr.value = ''
  if (!picked.value && !folder.value.trim()) return
  try {
    found.value = await api.post(`/projects/${props.id}/input/scan-folder`, source())
  } catch (e) {
    scanErr.value = e?.response?.data?.error || e?.message || String(e)
  }
}

async function showCombined() {
  combined.value = (await api.get(`/projects/${props.id}/input/combined`)).text
  combinedOpen.value = true
}

async function copyCombined() {
  await navigator.clipboard.writeText(combined.value)
  ElMessage.success('Đã chép file gộp')
}

async function importFolder() {
  if (importing.value || props.busy) return
  importing.value = true // khóa nút ngay, không chờ trang tải lại (tránh bấm 2 lần → "đang có tác vụ chạy")
  try {
    await api.post(`/projects/${props.id}/input/import-folder`, source())
    ElMessage.success('Đang nhập + chuyển — Claude viết lại hồ sơ nhân vật, thường 2–5 phút')
    emit('changed')
  } finally {
    setTimeout(() => { importing.value = false }, 3000)
  }
}

// tác vụ (cầu nối) xong → nạp lại input/
watch(() => props.busy, (b, was) => { if (was && !b) load() })

async function openInput() { await api.post(`/projects/${props.id}/open-folder`, { which: 'input' }) }

onMounted(load)
defineExpose({ load })
</script>

<style scoped>
.ok-box { background: #f0fdf4; border: 1px solid #86efac; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #166534; margin-bottom: 8px; }
.run-box { background: #fdf6ea; border: 1px solid #f0d79a; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #7a4f06; }
.warn-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #92400e; }
.pre { white-space: pre-wrap; font-size: 12px; max-height: 300px; overflow: auto; margin: 6px 0 0; font-family: Consolas, monospace; }
</style>
