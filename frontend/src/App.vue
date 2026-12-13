<template>
  <div class="layout">
    <aside class="side">
      <div class="side-head">
        <div class="brand-row"><img class="brand-logo" src="/logo.svg" alt="PAM Studio" /><div class="brand">PAM Studio<small>Kịch bản Drama → Google Flow</small></div></div>
        <el-button type="primary" style="width: 100%; margin-top: 12px" @click="newOpen = true">＋ Dự án mới</el-button>
        <el-button style="width: 100%; margin: 8px 0 0" @click="importOpen = true">⤓ Nhập từ app cũ</el-button>
      </div>
      <div class="plist">
        <div class="pitem" :class="{ active: !current }" @click="current = ''"><div class="pname">Tổng quan</div></div>
        <div class="plist-label">Dự án · {{ list.length }}</div>
        <div v-for="r in list" :key="r.project.id" class="pitem" :class="{ active: r.project.id === current }" @click="current = r.project.id">
          <div class="pname">{{ r.project.name }}</div>
          <div class="meta">
            <span v-if="r.running" class="live" title="Đang chạy" />
            <span v-if="r.project.mode !== 'WRITER'" class="eng-dot" :class="'eng-' + (r.project.videoEngine || 'OMNI')">{{ ENG_SHORT[r.project.videoEngine || 'OMNI'] }}</span>
            <span>{{ MODE_SHORT[r.project.mode] }} · {{ status(r) }} · ${{ r.cost.toFixed(2) }}</span>
          </div>
        </div>
      </div>
      <div class="side-foot row">
        <el-button class="grow" @click="settingsOpen = true">⚙ Cài đặt</el-button>
        <el-button class="grow" @click="rulesOpen = true">🛡 Quy chuẩn</el-button>
      </div>
    </aside>

    <main class="main">
      <ProjectView v-if="current" :id="current" :key="current" @changed="load" @deleted="onDeleted" />
      <div v-else>
        <h2 style="margin-top: 0">Tổng quan</h2>
        <div class="kpis">
          <div class="kpi"><div class="v">{{ list.length }}</div><div class="l">dự án</div></div>
          <div class="kpi"><div class="v">{{ list.filter((r) => r.running).length }}</div><div class="l">đang chạy</div></div>
          <div class="kpi"><div class="v">{{ list.filter((r) => r.project.omniStage === 'DONE').length }}</div><div class="l">đã giao prompt</div></div>
          <div class="kpi"><div class="v">${{ list.reduce((s, r) => s + r.cost, 0).toFixed(2) }}</div><div class="l">tổng chi phí</div></div>
        </div>
        <div class="card">
          <div v-if="!list.length" class="empty">Chưa có dự án. Bấm “＋ Dự án mới”.</div>
          <el-table v-else :data="list" size="small" @row-click="(r) => (current = r.project.id)" style="cursor: pointer">
            <el-table-column label="Dự án" min-width="220"><template #default="{ row }">{{ row.running ? '⏳ ' : '' }}<b>{{ row.project.name }}</b></template></el-table-column>
            <el-table-column label="Chế độ" width="150"><template #default="{ row }">{{ MODE_SHORT[row.project.mode] }}</template></el-table-column>
            <el-table-column label="Nhánh" width="150"><template #default="{ row }"><span v-if="row.project.mode !== 'WRITER'" class="eng-dot" :class="'eng-' + (row.project.videoEngine || 'OMNI')">{{ ENG_LONG[row.project.videoEngine || 'OMNI'] }}</span></template></el-table-column>
            <el-table-column label="Kịch bản" width="170"><template #default="{ row }">{{ row.project.mode === 'SCRIPT' ? '(có sẵn)' : row.writer || '—' }}</template></el-table-column>
            <el-table-column label="Bước prompt" width="120"><template #default="{ row }">{{ row.project.omniStage || '—' }}</template></el-table-column>
            <el-table-column label="Render" width="160">
              <template #default="{ row }">
                <template v-if="row.render">{{ row.render.ok }}/{{ row.render.total }}
                  <span class="muted">{{ row.render.retryRate >= 0 ? `· thừa ${Math.round(row.render.retryRate * 100)}%` : '' }}</span></template>
                <span v-else>—</span>
              </template>
            </el-table-column>
            <el-table-column label="Chi phí" width="100"><template #default="{ row }">${{ row.cost.toFixed(2) }}</template></el-table-column>
            <el-table-column label="Đang chạy" min-width="200"><template #default="{ row }">{{ row.running ? row.running.stage : '' }}</template></el-table-column>
          </el-table>
          <div class="muted" style="margin-top: 10px">Chi phí lấy từ sổ chi phí của từng dự án (giá quy đổi khi dùng gói Claude).</div>
        </div>
      </div>
    </main>

    <el-dialog v-model="newOpen" title="Dự án mới" width="720px">
      <el-form label-position="top">
        <el-form-item label="Tên dự án"><el-input v-model="newName" placeholder="VD: Quân Bài Cuối Ở Mayfair" @keyup.enter="create" /></el-form-item>
        <el-form-item label="Luồng làm việc">
          <div class="mode-cards">
            <button v-for="m in MODES" :key="m.key" type="button" class="mode-card" :class="{ on: newMode === m.key }" @click="newMode = m.key">
              <span class="mc-name">{{ m.name }}</span><span class="mc-sub">{{ m.sub }}</span>
            </button>
          </div>
        </el-form-item>
        <el-form-item v-if="newMode !== 'WRITER'" label="Nhánh video">
          <EnginePicker v-model="newEngine" v-model:seconds="newSeconds" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newOpen = false">Hủy</el-button>
        <el-button type="primary" :disabled="!newName.trim()" @click="create">Tạo</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="importOpen" title="Nhập dự án từ Script Studio cũ" width="760px">
      <div class="muted" style="margin-bottom: 8px">
        Chọn thư mục <code>data\projects</code> của app cũ (hoặc thư mục của một dự án). App nhập: IDEA, kịch bản/nhân vật đầu vào,
        thư mục Writer (gồm draft-1), nơi giao 6 file + bảng render, chi phí cũ (1 dòng trong sổ).
        <b>Không</b> nhập phim trong engine: phim cũ làm bằng bản engine IT đã sửa — dự án chưa xong Omni thì chạy lại Omni ở đây (bản gốc).
      </div>
      <div class="row">
        <el-input v-model="importPath" class="grow" placeholder="VD: …\Script Studio\data\projects" @keyup.enter="scan" />
        <el-button @click="browseImport">📁 Chọn…</el-button>
        <el-button type="primary" :disabled="!importPath.trim()" @click="scan">Tìm</el-button>
      </div>
      <el-table v-if="found.length" :data="found" size="small" style="margin-top: 10px">
        <el-table-column prop="name" label="Dự án" min-width="200" />
        <el-table-column label="Có" width="200"><template #default="{ row }">{{ [row.writer ? 'Writer' : '', row.input ? 'kịch bản' : '', row.deliveredTo ? '6 file' : ''].filter(Boolean).join(' · ') || '—' }}</template></el-table-column>
        <el-table-column prop="oldStage" label="Omni (cũ)" width="100" />
        <el-table-column label="Chi phí cũ" width="100"><template #default="{ row }">${{ row.oldCost.toFixed(2) }}</template></el-table-column>
        <el-table-column width="90"><template #default="{ row }"><el-button size="small" type="success" :loading="importing === row.path" @click="doImport(row)">Nhập</el-button></template></el-table-column>
      </el-table>
    </el-dialog>
    <SettingsDialog v-model="settingsOpen" />
    <RulesDialog v-model="rulesOpen" />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import api from './api'
import ProjectView from './components/ProjectView.vue'
import SettingsDialog from './components/SettingsDialog.vue'
import RulesDialog from './components/RulesDialog.vue'
import EnginePicker from './components/EnginePicker.vue'

const MODE_SHORT = { FULL: 'Trọn gói', WRITER: 'Chỉ kịch bản', SCRIPT: 'Kịch bản có sẵn' }
const ENG_SHORT = { OMNI: 'OMNI', SEEDANCE_888: '888', SEEDANCE_HAPPYWAN: 'HW' }
const ENG_LONG = { OMNI: 'Omni', SEEDANCE_888: 'Seedance 888API', SEEDANCE_HAPPYWAN: 'Seedance Happywan' }
const MODES = [
  { key: 'FULL', name: 'Trọn gói (KB all)', sub: 'IDEA → Writer (QC độc lập, bạn duyệt) → prompt video' },
  { key: 'SCRIPT', name: 'Kịch bản có sẵn', sub: 'Dán kịch bản (giữ 100% thoại) → prompt video' },
  { key: 'WRITER', name: 'Chỉ viết kịch bản', sub: 'Dừng sau khi duyệt kịch bản' },
]
const newEngine = ref('OMNI')
const newSeconds = ref(15)
const list = ref([])
const current = ref('')
const newOpen = ref(false)
const newName = ref('')
const newMode = ref('FULL')
const settingsOpen = ref(false)
const rulesOpen = ref(false)
const importOpen = ref(false)
const importPath = ref('')
const found = ref([])
const importing = ref('')

async function browseImport() {
  const r = await api.post('/settings/choose-folder', { current: importPath.value }, { timeout: 310000 })
  if (r.path) { importPath.value = r.path; await scan() }
}
async function scan() { found.value = await api.post('/import/scan', { path: importPath.value }) }
async function doImport(row) {
  importing.value = row.path
  try {
    const p = await api.post('/import', { path: row.path }, { timeout: 300000 })
    await load()
    importOpen.value = false
    current.value = p.id
  } finally { importing.value = '' }
}
let timer = null

function status(r) {
  const seed = (r.project.videoEngine || 'OMNI') !== 'OMNI'
  if (r.project.omniStage === 'DONE') return r.render ? `render ${r.render.ok}/${r.render.total}` : seed ? 'đã giao Excel' : 'đã giao 6 file'
  if (r.project.omniStage) return r.project.omniStage
  if (r.project.mode === 'SCRIPT') return 'chưa chạy'
  return r.writer || 'mới'
}

async function load() { list.value = await api.get('/projects') }

async function create() {
  const p = await api.post('/projects', { name: newName.value, mode: newMode.value, videoEngine: newMode.value === 'WRITER' ? 'OMNI' : newEngine.value, clipSeconds: String(newSeconds.value) })
  newOpen.value = false
  newName.value = ''
  await load()
  current.value = p.id
}

async function onDeleted() { current.value = ''; await load() }

onMounted(() => { load(); timer = setInterval(() => load().catch(() => {}), 15000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
.mode-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; }
.mode-card { text-align: left; border: 1px solid var(--line); background: var(--panel); border-radius: var(--r-md); padding: 12px 14px; cursor: pointer;
  display: flex; flex-direction: column; gap: 4px; font: inherit; color: var(--ink); line-height: 1.35; transition: border-color .15s, box-shadow .15s; }
.mode-card:hover { border-color: var(--ink-3); }
.mode-card.on { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.mc-name { font-family: var(--font-display); font-weight: 600; font-size: 14.5px; }
.mc-sub { font-size: 12px; color: var(--ink-3); }
</style>
