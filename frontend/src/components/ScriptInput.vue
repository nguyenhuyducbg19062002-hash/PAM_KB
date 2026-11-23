<template>
  <div>
    <div class="card">
      <div class="row"><b>📁 Nhập thư mục kịch bản có sẵn</b><span class="muted">kiểu Writer: <code>input.md</code> (IDEA, không bắt buộc) + kịch bản <code>.md</code> + <code>characters.md</code> — vd. KỊCH BẢN CHỊ HÀ\IDEA 22</span></div>
      <div class="row" style="margin-top: 8px">
        <el-input v-model="folder" :disabled="busy" placeholder="C:\...\IDEA 22" style="flex: 1" @change="scan" />
        <el-button :disabled="busy" @click="chooseFolder">Chọn…</el-button>
        <el-button :disabled="busy || !folder" @click="scan">Xem file</el-button>
        <el-popconfirm title="Ghi đè kịch bản + nhân vật trong input/ bằng bản chuyển từ thư mục này? (Claude viết lại characters.md theo định dạng Omni — 1–3 lượt; file gốc không bị sửa)" @confirm="importFolder">
          <template #reference><el-button type="primary" :disabled="busy || !found">⬇ Nhập + chuyển sang dạng Omni</el-button></template>
        </el-popconfirm>
      </div>
      <div v-if="found" class="muted" style="margin-top: 6px">
        Kịch bản: <b>{{ found.script }}</b> · Nhân vật: <b>{{ found.characters }}</b> · IDEA: <b>{{ found.idea || '(không có)' }}</b>
        <template v-if="found.skipped && found.skipped.length"> · bỏ qua: {{ found.skipped.join(', ') }}</template>
      </div>
      <div class="muted" style="margin-top: 4px">Thoại <code>**TÊN** (ghi chú) "lời"</code> được đổi bằng code (không đổi chữ); hồ sơ nhân vật được viết lại thành <code>## TÊN — TUỔI</code> + Id/Aliases/Visual/Voice; kiểm bằng bộ đọc của Omni. Bản chép nguyên ở <code>input/imported/</code>.</div>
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

const folder = ref('')
const found = ref(null)

async function chooseFolder() {
  const r = await api.post('/settings/choose-folder', { current: folder.value }, { timeout: 310000 })
  if (r.path) { folder.value = r.path; await scan() }
}

async function scan() {
  found.value = null
  if (!folder.value.trim()) return
  found.value = await api.post(`/projects/${props.id}/input/scan-folder`, { folder: folder.value.trim() })
}

async function importFolder() {
  await api.post(`/projects/${props.id}/input/import-folder`, { folder: folder.value.trim() })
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
