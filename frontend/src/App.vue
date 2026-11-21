<template>
  <div class="layout">
    <aside class="side">
      <div class="side-head">
        <div class="brand">Script Studio 2<small>IDEA → kịch bản → prompt Omni 15s → render</small></div>
        <el-button type="primary" style="width: 100%; margin-top: 12px" @click="newOpen = true">＋ Dự án mới</el-button>
      </div>
      <div class="plist">
        <div class="pitem" :class="{ active: !current }" @click="current = ''">📊 Tổng quan</div>
        <div v-for="r in list" :key="r.project.id" class="pitem" :class="{ active: r.project.id === current }" @click="current = r.project.id">
          <div>{{ r.running ? '⏳ ' : '' }}{{ r.project.name }}</div>
          <div class="meta">{{ MODE_SHORT[r.project.mode] }} · {{ status(r) }} · ${{ r.cost.toFixed(2) }}</div>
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
        <h2 style="margin-top: 0">📊 Tổng quan dự án</h2>
        <div class="card">
          <div v-if="!list.length" class="empty">Chưa có dự án. Bấm “＋ Dự án mới”.</div>
          <el-table v-else :data="list" size="small" @row-click="(r) => (current = r.project.id)" style="cursor: pointer">
            <el-table-column label="Dự án" min-width="220"><template #default="{ row }">{{ row.running ? '⏳ ' : '' }}<b>{{ row.project.name }}</b></template></el-table-column>
            <el-table-column label="Chế độ" width="150"><template #default="{ row }">{{ MODE_SHORT[row.project.mode] }}</template></el-table-column>
            <el-table-column label="Kịch bản" width="170"><template #default="{ row }">{{ row.project.mode === 'SCRIPT' ? '(có sẵn)' : row.writer || '—' }}</template></el-table-column>
            <el-table-column label="Omni" width="120"><template #default="{ row }">{{ row.project.omniStage || '—' }}</template></el-table-column>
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

    <el-dialog v-model="newOpen" title="Dự án mới" width="520px">
      <el-form label-position="top">
        <el-form-item label="Tên dự án"><el-input v-model="newName" placeholder="VD: Quân Bài Cuối Ở Mayfair" @keyup.enter="create" /></el-form-item>
        <el-form-item label="Luồng làm việc">
          <el-radio-group v-model="newMode" class="modes">
            <el-radio value="FULL">🚀 Trọn gói — IDEA → Writer Pipeline (QC độc lập, bạn duyệt) → prompt Omni → 6 file → bảng render</el-radio>
            <el-radio value="WRITER">✍ Chỉ viết kịch bản — dừng sau khi duyệt</el-radio>
            <el-radio value="SCRIPT">📄 Kịch bản có sẵn — dán kịch bản + nhân vật → prompt Omni → 6 file</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newOpen = false">Hủy</el-button>
        <el-button type="primary" :disabled="!newName.trim()" @click="create">Tạo</el-button>
      </template>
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

const MODE_SHORT = { FULL: 'Trọn gói', WRITER: 'Chỉ kịch bản', SCRIPT: 'Kịch bản có sẵn' }
const list = ref([])
const current = ref('')
const newOpen = ref(false)
const newName = ref('')
const newMode = ref('FULL')
const settingsOpen = ref(false)
const rulesOpen = ref(false)
let timer = null

function status(r) {
  if (r.project.omniStage === 'DONE') return r.render ? `render ${r.render.ok}/${r.render.total}` : 'đã giao 6 file'
  if (r.project.omniStage) return 'Omni ' + r.project.omniStage
  if (r.project.mode === 'SCRIPT') return 'chưa chạy'
  return r.writer || 'mới'
}

async function load() { list.value = await api.get('/projects') }

async function create() {
  const p = await api.post('/projects', { name: newName.value, mode: newMode.value })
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
.modes { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.modes :deep(.el-radio) { height: auto; white-space: normal; line-height: 1.4; }
</style>
