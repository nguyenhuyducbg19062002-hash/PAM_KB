<template>
  <div>
    <div class="card">
      <div class="row"><b>📄 Nhập kịch bản có sẵn — 1 file gộp (hoặc thư mục)</b></div>
      <div class="muted" style="margin-top: 4px">
        <b>1 file gộp</b> (.md/.txt) gồm 3 phần, mỗi phần mở đầu bằng một dòng đánh dấu:
        <code>===== IDEA =====</code> · <code>===== KỊCH BẢN =====</code> · <code>===== NHÂN VẬT =====</code> (IDEA có thể để trống).
        Hoặc chọn <b>thư mục</b> có <code>input.md</code> + kịch bản <code>.md</code> + <code>characters.md</code> (vd. KỊCH BẢN CHỊ HÀ\IDEA 22).
      </div>
      <div class="row" style="margin-top: 8px">
        <el-button type="success" plain :disabled="busy" @click="fileInput.click()">📄 Chọn file gộp…</el-button>
        <el-button plain :disabled="busy" @click="dirInput.click()">📁 Chọn thư mục…</el-button>
        <el-input v-model="folder" :disabled="busy" placeholder="…hoặc dán đường dẫn file / thư mục rồi Enter" style="flex: 1" @change="scanPath" />
        <input ref="fileInput" type="file" accept=".md,.txt" style="display: none" @change="onPickFile" />
        <input ref="dirInput" type="file" webkitdirectory style="display: none" @change="onPickDir" />
        <el-popconfirm title="Ghi đè kịch bản + nhân vật trong input/ bằng bản chuyển từ nguồn này? (Claude viết lại characters.md theo định dạng Omni — 1–3 lượt; file gốc không bị sửa)" @confirm="importFolder">
          <template #reference><el-button type="primary" :disabled="busy || !found">⬇ Nhập + chuyển sang dạng Omni</el-button></template>
        </el-popconfirm>
      </div>
      <div v-if="found" class="ok-box" style="margin-top: 6px">Nhận được: {{ found.describe }}</div>
      <div v-if="scanErr" class="warn-box" style="margin-top: 6px">{{ scanErr }}</div>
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
          ? 'Kịch bản + danh sách nhân vật có sẵn → kiểm bằng bộ đọc của Omni (không tốn token) → sang tab “③ Prompt Omni”.'
          : 'Đầu vào của bước Omni (input/). Chế độ Trọn gói: cầu nối tự ghi vào đây sau khi bạn Duyệt; có thể sửa tay trước khi chạy Omni.' }}
        Định dạng: <code>tools/INPUT-FORMAT.md</code> của engine — thoại dạng <code>**TÊN (ghi chú):** lời</code>;
        nhân vật <code>## TÊN — TUỔI</code> + <code>Id / Aliases / Visual / Voice</code>.
      </p>
      <div v-if="d.bridgeReport" class="ok-box">Cầu nối Writer → Omni đã chạy — xem <code>bridge-report.md</code> bên dưới. Duyệt các dòng có “(proposed)” trong nhân vật trước khi chạy Omni.</div>
      <el-tabs v-model="tab">
        <el-tab-pane label="Kịch bản (final script.md)" name="script">
          <el-input v-model="d.script" class="mono" type="textarea" :rows="22" :disabled="busy" placeholder="Dán toàn bộ kịch bản (tiếng Anh; tiếng khác thì engine dịch ở STAGE TRANSLATE)" />
        </el-tab-pane>
        <el-tab-pane label="Nhân vật (characters.md)" name="chars">
          <el-input v-model="d.characters" class="mono" type="textarea" :rows="22" :disabled="busy" />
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
        <el-button type="primary" :loading="checking" :disabled="busy" @click="check">🔍 Kiểm bằng bộ đọc của Omni</el-button>
        <span class="grow"></span>
        <el-button @click="openInput">📂 Thư mục input</el-button>
      </div>
      <div v-if="busy" class="muted" style="margin-top: 6px">Dự án đang có tác vụ chạy — chỉ xem.</div>
      <div v-if="checkOut" :class="checkOut.ok ? 'ok-box' : 'warn-box'" style="margin-top: 10px">
        <b>{{ checkOut.ok ? '✅ Bộ đọc của Omni đọc được' : '❌ Bộ đọc của Omni báo lỗi — sửa theo file:dòng bên dưới (hoặc để engine giao Claude sửa ở STAGE INPUT)' }}</b>
        <pre class="pre">{{ checkOut.output }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'

const props = defineProps({ id: String, project: Object, busy: Boolean })
const emit = defineEmits(['changed'])
const d = ref({ script: '', characters: '', bridgeReport: '' })
const tab = ref('script')
const checkOut = ref(null)
const checking = ref(false)

async function load() {
  const r = await api.get(`/projects/${props.id}`)
  d.value = { script: r.script, characters: r.characters, bridgeReport: r.bridgeReport }
}

async function saveDocs() {
  await api.put(`/projects/${props.id}`, { script: d.value.script, characters: d.value.characters })
  ElMessage.success('Đã lưu input/')
  emit('changed')
}

async function convert() {
  await saveDocs()
  const r = await api.post(`/projects/${props.id}/input/convert-dialogue`)
  d.value.script = r.script
  ElMessage.success(`Đã đổi ${r.converted} dòng thoại · người nói: ${(r.speakers || []).join(', ')}`)
}

async function check() {
  checking.value = true
  try {
    await saveDocs()
    checkOut.value = await api.post(`/projects/${props.id}/input/check`, {}, { timeout: 180000 })
  } finally { checking.value = false }
}

// nguồn nhập: chọn trong cửa sổ app (đọc nội dung ngay tại đây — nhanh, hộp chọn luôn nằm trên) hoặc dán đường dẫn
const folder = ref('')
const found = ref(null)
const scanErr = ref('')
const combinedOpen = ref(false)
const combined = ref('')
const fileInput = ref(null)
const dirInput = ref(null)
const picked = ref(null) // { files: [{name, text}], label }

const isText = (n) => /\.(md|txt)$/i.test(n)

async function onPickFile(e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (!f) return
  picked.value = { files: [{ name: f.name, text: await f.text() }], label: f.name }
  folder.value = ''
  await scan()
}

async function onPickDir(e) {
  const all = Array.from(e.target.files || [])
  e.target.value = ''
  if (!all.length) return
  // chỉ các file .md/.txt nằm ngay trong thư mục đã chọn (bỏ thư mục con như KET QUA…)
  const top = all.filter((f) => (f.webkitRelativePath || f.name).split('/').length === 2 && isText(f.name))
  const dirName = (all[0].webkitRelativePath || '').split('/')[0] || 'thư mục'
  picked.value = { files: await Promise.all(top.map(async (f) => ({ name: f.name, text: await f.text() }))), label: dirName }
  folder.value = ''
  await scan()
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
  await api.post(`/projects/${props.id}/input/import-folder`, source())
  ElMessage.success('Đang nhập + chuyển — xem tiến độ ở nhật ký tác vụ')
  emit('changed')
}

// tác vụ (cầu nối) xong → nạp lại input/
watch(() => props.busy, (b, was) => { if (was && !b) load() })

async function openInput() { await api.post(`/projects/${props.id}/open-folder`, { which: 'input' }) }

onMounted(load)
defineExpose({ load })
</script>

<style scoped>
.ok-box { background: #f0fdf4; border: 1px solid #86efac; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #166534; margin-bottom: 8px; }
.warn-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; color: #92400e; }
.pre { white-space: pre-wrap; font-size: 12px; max-height: 300px; overflow: auto; margin: 6px 0 0; font-family: Consolas, monospace; }
</style>
