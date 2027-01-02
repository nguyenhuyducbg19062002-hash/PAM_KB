<template>
  <div class="layout">
    <aside class="side" :class="{ open: sideOpen }">
      <div class="side-head">
        <div class="brand-row"><img class="brand-logo" src="/logo.svg" alt="PAM Studio" /><div class="brand">PAM Studio<small>Kịch bản Drama → Google Flow</small></div><button type="button" class="side-toggle" :aria-expanded="sideOpen" @click="sideOpen = !sideOpen">☰ Dự án</button></div>
        <el-button type="primary" style="width: 100%; margin-top: 12px" @click="openNew('')">＋ Dự án mới</el-button>
        <el-button style="width: 100%; margin: 8px 0 0" @click="importOpen = true">⤓ Nhập từ app cũ</el-button>
        <UpdateBanner />
      </div>
      <div class="plist">
        <div class="pitem" :class="{ active: !current }" @click="current = ''"><div class="pname">Tổng quan</div></div>
        <div class="plist-label">Dự án theo ngày · {{ list.length }}</div>
        <div v-for="mo in months" :key="mo.month" class="month-group">
        <div class="month-head" @click="toggleMonth(mo.month)">
          <span class="caret" :class="{ open: isMonthOpen(mo.month) }" />
          <span class="month-name">{{ monthLabel(mo.month) }}</span>
          <span class="day-count">{{ mo.count }} KB · {{ mo.days.length }} ngày</span>
          <span class="grow" />
          <button class="day-add del" title="Xóa cả tháng" @click.stop="askDelete(mo.items, 'cả ' + monthLabel(mo.month))">🗑</button>
        </div>
        <template v-if="isMonthOpen(mo.month)">
        <div v-for="g in mo.days" :key="g.day" class="day-group">
          <div class="day-head" :class="{ today: g.day === today }" @click="toggleDay(g.day)">
            <span class="caret" :class="{ open: isOpen(g.day) }" />
            <span class="day-name">{{ dayLabel(g.day) }}</span>
            <span class="day-count">{{ g.items.length }} KB<template v-if="g.running"> · <span class="live" /></template></span>
            <span class="grow" />
            <button class="day-add del" title="Xóa cả ngày" @click.stop="askDelete(g.items, 'ngày ' + dayLabel(g.day, true))">🗑</button>
            <button class="day-add" title="Thêm kịch bản vào ngày này" @click.stop="openNew(g.day)">＋</button>
          </div>
          <template v-if="isOpen(g.day)">
            <div v-for="r in g.items" :key="r.project.id" class="pitem" :class="{ active: r.project.id === current }" @click="current = r.project.id">
              <div class="pname">{{ r.project.name }}</div>
              <div class="meta">
                <span v-if="r.running" class="live" title="Đang chạy" />
                <span v-if="r.project.mode !== 'WRITER'" class="eng-dot" :class="'eng-' + (r.project.videoEngine || 'OMNI')">{{ ENG_SHORT[r.project.videoEngine || 'OMNI'] }}</span>
                <span>{{ MODE_SHORT[r.project.mode] }} · {{ status(r) }} · ${{ r.cost.toFixed(2) }}</span>
              </div>
            </div>
          </template>
        </div>
        </template>
        </div>
      </div>
      <div class="side-foot row">
        <el-button class="grow" @click="settingsOpen = true">⚙ Cài đặt</el-button>
        <el-button class="grow" @click="rulesOpen = true">🛡 Quy chuẩn</el-button>
      </div>
      <div class="side-user">
        <span>{{ user }}</span>
        <el-button link size="small" @click="emit('logout')">Đăng xuất</el-button>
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
          <div class="row" style="margin-bottom: 10px">
            <b>Danh sách</b>
            <span class="grow" />
            <el-button size="small" @click="openClean">🧹 Dọn dự án cũ</el-button>
            <el-select v-model="dayFilter" style="width: 230px" size="small" placeholder="Tất cả các ngày">
              <el-option label="Tất cả các ngày" value="" />
              <el-option-group v-for="mo in months" :key="mo.month" :label="monthLabel(mo.month)">
                <el-option :label="'Cả ' + monthLabel(mo.month).toLowerCase() + ' · ' + mo.count + ' KB'" :value="'m:' + mo.month" />
                <el-option v-for="g in mo.days" :key="g.day" :label="dayLabel(g.day) + ' · ' + g.items.length + ' KB'" :value="g.day" />
              </el-option-group>
            </el-select>
          </div>
          <div v-if="!list.length" class="empty">Chưa có dự án. Bấm “＋ Dự án mới”.</div>
          <el-table v-else :data="tableRows" size="small" @row-click="(r) => (current = r.project.id)" style="cursor: pointer">
            <el-table-column label="Ngày chạy" width="130"><template #default="{ row }">{{ dayLabel(row.day, true) }}</template></el-table-column>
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

    <el-dialog v-model="cleanOpen" title="🧹 Dọn dự án cũ" width="720px">
      <div class="row" style="margin-bottom: 10px">
        <span>Chọn dự án có ngày chạy cũ hơn</span>
        <el-segmented v-model="cleanMonths" :options="[{ label: '1 tháng', value: 1 }, { label: '2 tháng', value: 2 }, { label: '3 tháng', value: 3 }, { label: '6 tháng', value: 6 }]" @change="pickOld" />
        <span class="muted">(trước {{ dayLabel(cutoff, true) }})</span>
      </div>
      <el-table :data="cleanRows" size="small" max-height="380" @selection-change="(v) => (cleanSel = v)" ref="cleanTable" empty-text="Không có dự án nào cũ hơn mốc này">
        <el-table-column type="selection" width="40" :selectable="(r) => !r.running" />
        <el-table-column label="Ngày chạy" width="130"><template #default="{ row }">{{ dayLabel(row.day, true) }}</template></el-table-column>
        <el-table-column label="Dự án" min-width="200"><template #default="{ row }"><b>{{ row.project.name }}</b><span v-if="row.running" class="muted"> · đang chạy, bỏ qua</span></template></el-table-column>
        <el-table-column label="Trạng thái" min-width="140"><template #default="{ row }">{{ status(row) }}</template></el-table-column>
        <el-table-column label="Chi phí" width="90"><template #default="{ row }">${{ row.cost.toFixed(2) }}</template></el-table-column>
      </el-table>
      <p class="muted" style="margin-bottom: 0">Chỉ xóa dữ liệu dự án trong app (kịch bản đã nhập, tiến độ, sổ chi phí). <b>Thư mục kết quả đã giao (KET QUA PAM…) không bị xóa.</b> Không hoàn tác được.</p>
      <template #footer>
        <el-button @click="cleanOpen = false">Hủy</el-button>
        <el-button type="danger" :disabled="!cleanSel.length" @click="askDelete(cleanSel, cleanSel.length + ' dự án đã chọn', () => (cleanOpen = false))">Xóa {{ cleanSel.length }} dự án</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="newOpen" title="Dự án mới" width="720px">
      <el-form label-position="top">
        <el-form-item label="Ngày chạy">
          <div class="row" style="width: 100%">
            <el-select v-model="newDayPick" style="width: 260px" @change="(v) => { if (v !== '__new') newDay = v }">
              <el-option v-for="g in groups" :key="g.day" :label="dayLabel(g.day) + ' · đã có ' + g.items.length + ' KB'" :value="g.day" />
              <el-option label="＋ Ngày mới…" value="__new" />
            </el-select>
            <el-date-picker v-if="newDayPick === '__new'" v-model="newDay" type="date" value-format="YYYY-MM-DD" format="DD/MM/YYYY" placeholder="Chọn ngày" style="width: 170px" />
            <span class="muted">Kịch bản sẽ nằm trong nhóm {{ newDay ? dayLabel(newDay) : '…' }}</span>
          </div>
        </el-form-item>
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import api from './api'
import ProjectView from './components/ProjectView.vue'
import SettingsDialog from './components/SettingsDialog.vue'
import RulesDialog from './components/RulesDialog.vue'
import EnginePicker from './components/EnginePicker.vue'
import UpdateBanner from './components/UpdateBanner.vue'

defineProps({ user: { type: String, default: '' } })
const emit = defineEmits(['logout'])

const current = ref(localStorage.getItem('pam.current') || '') // id dự án đang mở ('' = Tổng quan); đứng trước các watch dùng nó, không thì bản dev của Vite báo lỗi
const MODE_SHORT = { FULL: 'Trọn gói', WRITER: 'Chỉ kịch bản', SCRIPT: 'Kịch bản có sẵn' }
const ENG_SHORT = { OMNI: 'OMNI', SEEDANCE_888: '888', SEEDANCE_HAPPYWAN: 'HW' }
const ENG_LONG = { OMNI: 'Omni', SEEDANCE_888: 'Seedance 888API', SEEDANCE_HAPPYWAN: 'Seedance Happywan' }
const MODES = [
  { key: 'FULL', name: 'Trọn gói (KB all)', sub: 'IDEA → Writer (QC độc lập, bạn duyệt) → prompt video' },
  { key: 'SCRIPT', name: 'Kịch bản có sẵn', sub: 'Dán kịch bản (giữ 100% thoại) → prompt video' },
  { key: 'WRITER', name: 'Chỉ viết kịch bản', sub: 'Dừng sau khi duyệt kịch bản' },
]
// ---- quản lý theo ngày (14/12/2026): mỗi dự án có ngày chạy; thanh bên gom theo ngày, mới nhất trên cùng
const pad = (n) => String(n).padStart(2, '0')
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = isoOf(new Date())
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
function dayLabel(iso, short) {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const diff = Math.round((dt - new Date(new Date().toDateString())) / 86400000)
  const base = `${WD[dt.getDay()]}, ${pad(d)}/${pad(m)}${y !== new Date().getFullYear() ? '/' + y : ''}`
  if (short) return base
  return diff === 0 ? 'Hôm nay · ' + base : diff === 1 ? 'Ngày mai · ' + base : diff === -1 ? 'Hôm qua · ' + base : base
}
const groups = computed(() => {
  const m = new Map()
  for (const r of list.value) { const k = r.day || today; if (!m.has(k)) m.set(k, []); m.get(k).push(r) }
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([day, items]) => ({ day, items: items.sort((a, b) => a.project.createdAt - b.project.createdAt), running: items.some((x) => x.running) }))
})
const dayFilter = ref('')
const tableRows = computed(() => (dayFilter.value ? list.value.filter((r) => (dayFilter.value.startsWith('m:') ? (r.day || '').startsWith(dayFilter.value.slice(2)) : r.day === dayFilter.value)) : list.value)
  .slice().sort((a, b) => (a.day === b.day ? a.project.createdAt - b.project.createdAt : a.day < b.day ? 1 : -1)))
const sideOpen = ref(false) // màn hẹp: thanh bên thu lại thành một hàng
watch(current, (id) => { sideOpen.value = false; localStorage.setItem('pam.current', id) }) // đăng nhập lại / mở lại app thì về đúng dự án đang làm
const openDays = ref(JSON.parse(localStorage.getItem('pam.openDays') || '{}'))
watch(openDays, (v) => localStorage.setItem('pam.openDays', JSON.stringify(v)), { deep: true })
function isOpen(day) {
  if (day in openDays.value) return openDays.value[day]
  return true // ngày mặc định mở; gập theo tháng (tháng cũ mặc định gập)
}
function toggleDay(day) { openDays.value = { ...openDays.value, [day]: !isOpen(day) } }
// dự án đang mở luôn hiện trong nhóm của nó
watch(() => current.value, (id) => { const r = list.value.find((x) => x.project.id === id); if (r && !isOpen(r.day)) toggleDay(r.day) })
// ---- tháng → ngày → kịch bản (14/12/2026)
const monthLabel = (ym) => { const [y, m] = ym.split('-'); return `Tháng ${Number(m)}/${y}` }
const months = computed(() => {
  const m = new Map()
  for (const g of groups.value) { const k = g.day.slice(0, 7); if (!m.has(k)) m.set(k, []); m.get(k).push(g) }
  return [...m.entries()].map(([month, days]) => ({ month, days, items: days.flatMap((d) => d.items), count: days.reduce((s, d) => s + d.items.length, 0) }))
})
const openMonths = ref(JSON.parse(localStorage.getItem('pam.openMonths') || '{}'))
watch(openMonths, (v) => localStorage.setItem('pam.openMonths', JSON.stringify(v)), { deep: true })
function isMonthOpen(mo) {
  if (mo in openMonths.value) return openMonths.value[mo]
  return mo >= today.slice(0, 7) || months.value.findIndex((x) => x.month === mo) === 0 // mặc định chỉ mở tháng này (hoặc tháng mới nhất)
}
function toggleMonth(mo) { openMonths.value = { ...openMonths.value, [mo]: !isMonthOpen(mo) } }
watch(() => current.value, (id) => { const r = list.value.find((x) => x.project.id === id); if (r && !isMonthOpen(r.day.slice(0, 7))) toggleMonth(r.day.slice(0, 7)) })

// ---- xóa ngày / tháng / dự án cũ
async function askDelete(rows, what, after) {
  const busy = rows.filter((r) => r.running)
  const ids = rows.filter((r) => !r.running).map((r) => r.project.id)
  if (!ids.length) { ElMessage.warning('Các dự án này đang chạy — bấm Dừng trước.'); return }
  try {
    await ElMessageBox.confirm(
      `Xóa ${ids.length} dự án của ${what}?${busy.length ? ` (${busy.length} dự án đang chạy sẽ được giữ lại)` : ''}\n\nChỉ xóa dữ liệu trong app; thư mục kết quả đã giao không bị xóa. Không hoàn tác được.`,
      'Xác nhận xóa', { type: 'warning', confirmButtonText: 'Xóa', cancelButtonText: 'Hủy', confirmButtonClass: 'el-button--danger' })
  } catch { return }
  const r = await api.post('/projects/bulk-delete', { ids })
  if (ids.includes(current.value)) current.value = ''
  await load()
  ElMessage.success(`Đã xóa ${r.deleted.length} dự án${r.skipped.length ? `, bỏ qua ${r.skipped.length} đang chạy` : ''}`)
  if (after) after()
}
const cleanOpen = ref(false)
const cleanMonths = ref(3)
const cleanSel = ref([])
const cleanTable = ref(null)
const cutoff = computed(() => { const d = new Date(); d.setMonth(d.getMonth() - cleanMonths.value); return isoOf(d) })
const cleanRows = computed(() => list.value.filter((r) => (r.day || today) < cutoff.value).sort((a, b) => (a.day < b.day ? -1 : 1)))
async function pickOld() {
  await nextTick()
  cleanTable.value?.clearSelection()
  for (const r of cleanRows.value) if (!r.running) cleanTable.value?.toggleRowSelection(r, true)
}
function openClean() { cleanOpen.value = true; pickOld() }
const newDay = ref(today)
const newDayPick = ref(today)
function openNew(day) {
  const d = day || today
  newDay.value = d
  newDayPick.value = groups.value.some((g) => g.day === d) ? d : '__new'
  newOpen.value = true
}
const newEngine = ref('OMNI')
const newSeconds = ref(15)
const list = ref([])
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

async function load() {
  list.value = await api.get('/projects')
  if (current.value && !list.value.some((r) => r.project.id === current.value)) current.value = '' // dự án nhớ từ lần trước đã bị xóa
}

async function create() {
  const p = await api.post('/projects', { day: newDay.value || today, name: newName.value, mode: newMode.value, videoEngine: newMode.value === 'WRITER' ? 'OMNI' : newEngine.value, clipSeconds: String(newSeconds.value) })
  newOpen.value = false
  newName.value = ''
  await load()
  current.value = p.id
  openDays.value = { ...openDays.value, [p.day]: true }
}

async function onDeleted() { current.value = ''; await load() }

onMounted(() => { load(); timer = setInterval(() => load().catch(() => {}), 15000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
.month-group { margin-bottom: 6px; }
.month-head { display: flex; align-items: center; gap: 6px; padding: 8px 8px 8px 6px; border-radius: 8px; cursor: pointer; color: var(--side-ink-2); font-size: 12px; user-select: none; text-transform: uppercase; letter-spacing: .04em; }
.month-head:hover { background: var(--side-2); }
.month-name { font-weight: 700; color: var(--side-ink); font-family: var(--font-display); }
.month-head:hover .day-add { opacity: 1; }
.month-group .day-group { margin-left: 8px; }
.day-add.del:hover { border-color: #e5484d; color: #e5484d; }
.day-head.today .day-add.del { opacity: 0; }
.day-head:hover .day-add.del { opacity: 1; }
.day-group { margin-bottom: 4px; }
.day-head { display: flex; align-items: center; gap: 6px; padding: 7px 8px 7px 10px; border-radius: 8px; cursor: pointer; color: var(--side-ink-2); font-size: 12.5px; user-select: none; }
.day-head:hover { background: var(--side-2); color: var(--side-ink); }
.day-head.today .day-name { color: var(--accent); }
.day-name { font-weight: 600; color: var(--side-ink); }
.day-count { font-size: 11.5px; display: inline-flex; align-items: center; gap: 4px; }
.caret { display: inline-block; width: 0; height: 0; border-left: 5px solid currentColor; border-top: 4px solid transparent; border-bottom: 4px solid transparent; margin: 0 3px 0 1px; transition: transform .15s; }
.caret.open { transform: rotate(90deg); }
.day-add { border: 1px solid #3a3b42; background: transparent; color: var(--side-ink-2); border-radius: 6px; width: 22px; height: 22px; line-height: 18px; cursor: pointer; font-size: 13px; padding: 0; opacity: 0; transition: opacity .15s; }
.day-head:hover .day-add, .day-head.today .day-add { opacity: 1; }
.day-add:hover { border-color: var(--accent); color: var(--accent); }
.day-group .pitem { margin-left: 10px; }
.day-group .pitem .meta { flex-wrap: nowrap; white-space: nowrap; overflow: hidden; }
.day-group .pitem .meta > span:last-child { overflow: hidden; text-overflow: ellipsis; }
.mode-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; }
.mode-card { text-align: left; border: 1px solid var(--line); background: var(--panel); border-radius: var(--r-md); padding: 12px 14px; cursor: pointer;
  display: flex; flex-direction: column; gap: 4px; font: inherit; color: var(--ink); line-height: 1.35; transition: border-color .15s, box-shadow .15s; }
.mode-card:hover { border-color: var(--ink-3); }
.mode-card.on { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.mc-name { font-family: var(--font-display); font-weight: 600; font-size: 14.5px; }
.mc-sub { font-size: 12px; color: var(--ink-3); }
</style>
