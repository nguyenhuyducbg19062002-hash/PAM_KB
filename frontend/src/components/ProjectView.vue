<template>
  <div v-if="p">
    <div class="row head">
      <h2 style="margin: 0">🎬 {{ p.name }}</h2>
      <el-tag effect="plain">{{ MODE[p.mode] }}</el-tag>
      <el-tag v-if="p.series" type="success" effect="plain">series: {{ p.series }}</el-tag>
      <el-tag v-if="d.running" type="primary">⏳ {{ d.running.kind }} · {{ d.running.stage }}</el-tag>
      <span class="stat">Chi phí ≈ <b>${{ (d.cost || 0).toFixed(2) }}</b></span>
      <span class="grow"></span>
      <el-popover placement="bottom-end" :width="420" trigger="click">
        <template #reference><el-button :type="(p.ruleIds || []).length ? 'default' : 'danger'">🛡 Quy chuẩn ({{ (p.ruleIds || []).length }})</el-button></template>
        <div class="muted" style="margin-bottom: 6px">Quy chế làm video — nạp vào MỌI bước viết / cầu nối / Omni. Người đọc QC độc lập không nhận (đúng RUN_PROMPT).</div>
        <el-checkbox-group v-model="p.ruleIds" @change="saveAll">
          <div v-for="r in rules" :key="r.id"><el-checkbox :value="r.id">{{ r.name }}</el-checkbox></div>
        </el-checkbox-group>
        <el-button size="small" style="margin-top: 8px" @click="rulesOpen = true">Sửa bộ luật…</el-button>
      </el-popover>
      <el-select v-model="p.mode" style="width: 190px" :disabled="!!d.running" @change="saveAll">
        <el-option v-for="(v, k) in MODE" :key="k" :label="v" :value="k" />
      </el-select>
      <el-tooltip placement="bottom" :show-after="300"
                  content="Tạo hình nhân vật. “Theo luật thị trường”: vai chính theo nhóm người của quy chuẩn thị trường đã chọn (vd. Thị trường Mỹ → người Mỹ da trắng), như trước. “Theo kịch bản”: giữ đúng sắc tộc, màu da, kiểu tóc mà kịch bản / danh mục biên kịch ghi; quy chuẩn thị trường không nạp vào bước nào. Chọn trước khi viết / nhập kịch bản.">
        <el-select v-model="p.casting" style="width: 230px" :disabled="!!d.running" @change="saveAll">
          <el-option label="🎭 Tạo hình: theo luật thị trường" value="market" />
          <el-option label="🎭 Tạo hình: theo kịch bản" value="script" />
        </el-select>
      </el-tooltip>
      <el-tooltip v-if="p.mode !== 'WRITER'" placement="bottom" :show-after="300"
                  content="Tự động: Claude / engine chọn độ dài từng prompt theo nội dung cảnh (3–15s, IDE 31: phần lớn 13–15s). Chọn “Tối đa Ns” để giới hạn trần thấp hơn. Chọn trước khi Omni viết plan — sau đó bị khoá. Trần thấp hơn → nhiều segment hơn, tốn hơn.">
        <el-select v-model="p.segmentSeconds" style="width: 250px" :disabled="!!d.running" @change="saveAll">
          <el-option v-for="s in [15, 14, 13, 12, 11, 10]" :key="s" :label="s === 15 ? '⏱ Tự động theo cảnh (tối đa 15s)' : `⏱ Tối đa ${s}s / prompt`" :value="s" />
        </el-select>
      </el-tooltip>
      <el-tooltip v-if="p.mode !== 'WRITER'" placement="bottom" :show-after="300"
                  content="Duyệt kịch bản xong (hoặc nhập kịch bản có sẵn xong) thì tự chạy cầu nối rồi chạy luôn Omni, tự xác nhận dự báo — không chờ bấm. Vẫn dừng khi Claude cần bạn quyết, chạm giới hạn chi phí hoặc hạn mức Claude.">
        <el-checkbox v-model="p.autoRun" border @change="saveAll">⏭ Tự chạy hết</el-checkbox>
      </el-tooltip>
      <el-tooltip v-if="p.mode !== 'SCRIPT'" placement="bottom" :show-after="300"
                  content="Tự duyệt kịch bản theo quyết định QC của người đọc độc lập: “Đạt” → duyệt luôn; “Sửa cục bộ / Sửa cấu trúc” → tự chạy một vòng sửa rồi duyệt bản sau sửa; “Chưa đủ dữ liệu” hoặc không đọc ra → dừng chờ bạn. Khác quy trình gốc (chủ dự án tự đọc QC rồi duyệt).">
        <el-checkbox v-model="p.autoApprove" border :disabled="p.fullAuto" @change="saveAll">✅ Tự duyệt</el-checkbox>
      </el-tooltip>
      <el-tooltip placement="bottom" :show-after="300" :width="420">
        <template #content>
          <div style="max-width: 420px">
            Tối bấm, sáng có bộ giao. Bật = “Tự chạy hết” + “Tự duyệt”, và thêm:<br>
            • Claude hỏi → tự chọn phương án an toàn cho hình ảnh (giữ đúng kịch bản), ghi lại.<br>
            • QC chưa đạt → chạy vòng sửa rồi đi tiếp, đánh dấu đỏ trong báo cáo sáng.<br>
            • Hết hạn mức Claude → tự thử lại mỗi 30 phút (tối đa 8 giờ). Bước lặp / lỗi → tự chạy lại 2 lần.<br>
            • Chạm giới hạn chi phí → chạy tiếp khi còn “Ngân sách một đêm” (Cài đặt); không đặt thì dừng.<br>
            Không bỏ bước kiểm tra nào. Vẫn dừng khi: bấm Dừng, thiếu dữ liệu bắt buộc, hết ngân sách. Ảnh chờ duyệt không bao giờ tự gắn.<br>
            Sáng xem <b>BAO-CAO-SANG.md</b> (thư mục giao › Tài liệu phụ, và thư mục dự án).
          </div>
        </template>
        <el-checkbox v-model="p.fullAuto" border :disabled="!!d.running && !p.fullAuto" @change="saveAll">🤖 Tự động hoàn toàn</el-checkbox>
      </el-tooltip>
      <el-popconfirm title="Xóa dự án này (cả thư mục data/projects/…)? Phim trong engine và bộ 6 file đã giao không bị xóa." @confirm="del">
        <template #reference><el-button type="danger" plain :disabled="!!d.running">Xóa</el-button></template>
      </el-popconfirm>
    </div>

    <ProgressBar :id="id" @tab="(t) => (tab = t)" @changed="onProgress" />

    <el-tabs :key="panelKey" v-model="tab" @tab-change="onTab">
      <el-tab-pane v-if="p.mode !== 'SCRIPT'" label="① Kịch bản (Writer Pipeline)" name="writer">
        <WriterPanel v-if="tab === 'writer'" :id="id" :project="p" :save="saveAll" @approved="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" :label="p.mode === 'SCRIPT' ? '② Kịch bản có sẵn' : '② Đầu vào Omni'" name="input">
        <ScriptInput v-if="tab === 'input'" :id="id" :project="p" :busy="!!d.running" :running="d.running" @changed="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" label="③ Prompt Omni (Nhánh B 15s)" name="omni">
        <OmniPanel v-if="tab === 'omni'" :id="id" :project="p" :save="saveAll" @changed="reload" />
      </el-tab-pane>
      <el-tab-pane v-if="p.mode !== 'WRITER'" label="④ Giao & Render" name="render">
        <RenderBoard v-if="tab === 'render'" :id="id" :project="p" :files="d.files" />
      </el-tab-pane>
      <el-tab-pane label="📣 Phát hành" name="release">
        <ReleasePanel v-if="tab === 'release'" :id="id" :project="p" :save="saveAll" />
      </el-tab-pane>
      <el-tab-pane label="💰 Chi phí" name="cost">
        <CostPanel v-if="tab === 'cost'" :id="id" />
      </el-tab-pane>
    </el-tabs>
    <RulesDialog v-model="rulesOpen" @saved="loadRules" />
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import api from '../api'
import WriterPanel from './WriterPanel.vue'
import ScriptInput from './ScriptInput.vue'
import OmniPanel from './OmniPanel.vue'
import RenderBoard from './RenderBoard.vue'
import CostPanel from './CostPanel.vue'
import ReleasePanel from './ReleasePanel.vue'
import RulesDialog from './RulesDialog.vue'
import ProgressBar from './ProgressBar.vue'

const props = defineProps({ id: String })
const emit = defineEmits(['changed', 'deleted'])
const MODE = { FULL: 'Trọn gói: IDEA → 6 file', WRITER: 'Chỉ viết kịch bản', SCRIPT: 'Kịch bản có sẵn → 6 file' }
const d = ref({})
const p = ref(null)
const tab = ref('writer')
const rules = ref([])
const rulesOpen = ref(false)
const panelKey = ref(0)

/** Thanh tiến độ báo một tác vụ vừa bắt đầu / kết thúc: tải lại dự án và các tab để thấy trạng thái mới. */
async function onProgress() {
  await reload()
  panelKey.value++
}

function firstTab() {
  const m = p.value.mode
  if (m === 'SCRIPT') return p.value.film ? 'omni' : 'input'
  if (m === 'FULL' && p.value.film) return p.value.omniStage === 'DONE' ? 'render' : 'omni'
  return 'writer'
}

async function reload() {
  d.value = await api.get(`/projects/${props.id}`)
  const prev = p.value
  p.value = d.value.project
  if (!p.value.ruleIds) p.value.ruleIds = []
  if (!prev || prev.id !== p.value.id) tab.value = firstTab()
  emit('changed')
}

async function saveAll() {
  const r = await api.put(`/projects/${props.id}`, {
    name: p.value.name, mode: p.value.mode, ruleIds: p.value.ruleIds, series: p.value.series || '',
    writerIdea: p.value.writerIdea, writerTarget: p.value.writerTarget, writerScenes: p.value.writerScenes,
    promptStyle: p.value.promptStyle, segmentSeconds: p.value.segmentSeconds || 15, autoRun: !!p.value.autoRun, autoApprove: !!p.value.autoApprove,
    casting: p.value.casting || 'market', fullAuto: !!p.value.fullAuto,
  })
  if (r.project) Object.assign(p.value, { autoRun: r.project.autoRun, autoApprove: r.project.autoApprove })
  d.value = r
  Object.assign(p.value, { updatedAt: r.project.updatedAt })
  const valid = { FULL: ['writer', 'input', 'omni', 'render', 'release', 'cost'], WRITER: ['writer', 'release', 'cost'], SCRIPT: ['input', 'omni', 'render', 'release', 'cost'] }[p.value.mode]
  if (!valid.includes(tab.value)) tab.value = valid[0]
  emit('changed')
}

async function loadRules() { rules.value = await api.get('/rules') }
async function del() { await api.delete(`/projects/${props.id}`); emit('deleted') }
function onTab() { api.get(`/projects/${props.id}`).then((r) => { d.value = r }) }

watch(() => props.id, async () => { p.value = null; await reload() })
onMounted(async () => { await Promise.all([reload(), loadRules()]) })
</script>

<style scoped>
.head { margin-bottom: 12px; }
</style>
