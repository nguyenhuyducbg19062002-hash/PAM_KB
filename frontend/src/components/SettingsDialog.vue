<template>
  <el-dialog :model-value="modelValue" title="Cài đặt" width="720px" @update:model-value="$emit('update:modelValue', $event)" @open="load">
    <el-form v-if="s" label-position="top">
      <el-form-item label="Cách gọi Claude">
        <el-radio-group v-model="s.engine">
          <el-radio value="cli">Claude Code (gói Claude đã đăng nhập, không cần API key)</el-radio>
          <el-radio value="api">API key</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="s.engine !== 'api'" label="Claude Code (claude.exe)">
        <el-input v-model="s.claudeCli" placeholder="Để trống = tự tìm. Chỉ nhận claude.exe thật của Anthropic" />
        <div class="muted">{{ s.cliFound ? '✅ ' + s.cliPath : '❌ Không thấy claude.exe — cài Claude Code rồi gõ `claude` một lần để đăng nhập' }}</div>
        <div v-if="!s.gitBash" class="muted">❌ Chưa có Git for Windows: Claude cần nó để chạy lệnh kiểm. Cài ở <a href="https://git-scm.com/download/win" target="_blank" rel="noopener">git-scm.com</a> rồi mở lại app.</div>
        <div class="muted">Dùng hạn mức của gói Claude. Số “chi phí” là giá quy đổi theo API (không bị tính tiền). Chạm hạn mức 5 giờ → app tự TẠM DỪNG, giữ tiến độ.</div>
      </el-form-item>
      <el-form-item v-if="s.engine === 'api'" label="API key Claude (Anthropic)">
        <el-input v-model="key" type="password" show-password :placeholder="s.hasApiKey ? 'Đã lưu: ' + s.apiKeyMasked + ' — để trống nếu không đổi' : 'sk-ant-…'" />
        <div class="muted">Key chỉ lưu trên máy này (data/settings.json), chỉ gửi tới api.anthropic.com.</div>
      </el-form-item>

      <div class="row">
        <el-form-item label="Model chính" class="grow">
          <el-select v-model="s.model" style="width: 100%" allow-create filterable>
            <el-option v-for="m in MODELS" :key="m.value" :label="m.label" :value="m.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="Effort chính">
          <el-select v-model="s.effort" style="width: 150px">
            <el-option v-for="e in EFFORTS" :key="e" :label="e" :value="e" />
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="Model / effort riêng theo bước (trống = dùng model chính)">
        <div style="width: 100%">
          <div class="row" style="margin-bottom: 6px">
            <span class="muted grow">PLANS chiếm ~85–90% token của bước Omni. Hạ model ở đây tiết kiệm nhiều nhất — nhưng hãy thử 1 phim / 1 cảnh trước: gate của engine vẫn kiểm như cũ, chất lượng diễn đạt thì phải tự xem.</span>
            <el-button size="small" @click="suggest">💡 Gợi ý tiết kiệm</el-button>
            <el-button size="small" @click="clearSteps">Xóa hết</el-button>
          </div>
          <el-table :data="STEPS" size="small" border>
            <el-table-column prop="label" label="Bước" min-width="230" />
            <el-table-column label="Model" min-width="200">
              <template #default="{ row }">
                <el-select v-model="s.stageModels[row.key]" size="small" clearable filterable allow-create placeholder="(model chính)" style="width: 100%">
                  <el-option v-for="m in MODELS" :key="m.value" :label="m.short" :value="m.value" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="Effort" width="130">
              <template #default="{ row }">
                <el-select v-model="s.stageEffort[row.key]" size="small" clearable placeholder="(chính)">
                  <el-option v-for="e in EFFORTS" :key="e" :label="e" :value="e" />
                </el-select>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-form-item>

      <el-form-item label="Bộ viết kịch bản (MICRO_DRAMA v2.0-dev của sếp, tích hợp sẵn)">
        <div class="muted">{{ s.writerFound ? '✅' : '❌' }} {{ s.writerUsed }}</div>
      </el-form-item>
      <el-form-item label="Bộ làm prompt video (Omni-Flash-Pipeline Nhánh B 15s)">
        <div class="muted">{{ s.pipelineFound ? '✅' : '❌' }} {{ s.pipelineBundled ? 'Bản gốc tích hợp sẵn' : 'Thư mục riêng' }}: {{ s.pipelineUsed }}
          <el-button v-if="s.pipelineDir" link type="primary" @click="s.pipelineDir = ''">Dùng bản tích hợp sẵn (bấm Lưu để đổi)</el-button></div>
        <div class="muted">{{ s.seedanceFound ? '✅' : '❌' }} Seedance25-Pipeline (nhánh 888API): {{ s.seedanceUsed }}</div>
        <div class="muted">{{ s.seedanceHappywanFound ? '✅' : '❌' }} Seedance25-Pipeline-Happywan (nhánh Happywan): {{ s.seedanceHappywanUsed }}</div>
        <div class="muted">Node: {{ s.nodePath || '❌ không thấy' }} · Python: {{ s.pythonPath || '❌ không thấy' }}</div>
      </el-form-item>
      <el-form-item label="Nơi giao 6 file (mỗi dự án một thư mục “KB <tên dự án>”)">
        <div class="row" style="gap: 8px; width: 100%;">
          <el-input v-model="s.deliverRoot" style="flex: 1;" />
          <el-button :loading="browsing" @click="browse">📁 Chọn…</el-button>
        </div>
      </el-form-item>
      <div class="row">
        <el-form-item label="Giới hạn chi phí mỗi lần chạy (USD quy đổi, 0 = không giới hạn)">
          <el-input-number v-model="s.maxCostPerRun" :min="0" :step="5" />
        </el-form-item>
        <el-form-item label="Ngân sách một đêm — 🤖 Tự động hoàn toàn (USD, 0 = chạm giới hạn thì dừng)">
          <el-input-number v-model="s.nightBudget" :min="0" :step="10" />
        </el-form-item>
        <el-form-item label="Số Claude song song ở PLANS">
          <el-input-number v-model="s.parallelWorkers" :min="1" :max="8" />
        </el-form-item>
        <el-form-item label="Giá 1 credit render (USD)">
          <el-input-number v-model="s.renderCreditUsd" :min="0" :step="0.01" :precision="3" />
        </el-form-item>
        <el-form-item label="Kiểm độ phủ kịch bản">
          <el-tooltip placement="top" :show-after="300" content="Trước khi giao: máy kiểm chữ trên màn hình, Claude chấm hành động / diễn xuất của từng prompt so với kịch bản gốc; chỗ thiếu tự giao sửa tối đa 2 vòng. Tắt = giao như cũ.">
            <el-switch v-model="s.fidelityCheck" />
          </el-tooltip>
        </el-form-item>
        <el-form-item label="Tự cài bản mới">
          <el-tooltip placement="top" :show-after="300" content="Mỗi lần dev đẩy lên nhánh main, GitHub đăng bản mới. App hỏi lúc mở và mỗi 30 phút, có bản mới thì thông báo và nút “⬇ Cập nhật” ở thanh bên sáng lên. Tắt (mặc định) = bạn bấm nút đó để cập nhật. Bật = khỏi bấm: tự tải, tự cài rồi mở lại khi không có tác vụ đang chạy.">
            <el-switch v-model="s.autoUpdate" />
          </el-tooltip>
          <span class="muted" style="margin-left: 10px">Bản đang chạy: <b>{{ upd ? upd.current : '…' }}</b><template v-if="upd && upd.latest"> · mới nhất trên GitHub: <b>{{ upd.latest }}</b></template><template v-if="upd && upd.why"> · {{ upd.why }}</template><template v-if="upd && upd.error"> · {{ upd.error }}</template></span>
        </el-form-item>
        <el-form-item v-if="s.engine === 'api'" label="Fallback khi model từ chối">
          <el-switch v-model="s.serverFallback" />
        </el-form-item>
      </div>
      <div class="muted">Song song: CLAUDE.md của Omni gợi ý đợt 5–8 agent. Nhiều hơn thì nhanh hơn nhưng chạm hạn mức gói sớm hơn. Giá credit dùng để tính chi phí render / phút phim ở tab Chi phí.</div>
    </el-form>
    <template #footer>
      <span v-if="saving && checksClaude" class="muted" style="margin-right: 12px">Đang kiểm chữ ký của claude.exe, có thể mất vài giây…</span>
      <el-button :disabled="saving" @click="$emit('update:modelValue', false)">Đóng</el-button>
      <el-button type="primary" :loading="saving" @click="save">{{ saving ? 'Đang lưu…' : 'Lưu' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'

defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue', 'saved'])
const s = ref(null)
const key = ref('')
const browsing = ref(false)
const saving = ref(false)
const checksClaude = computed(() => !!s.value?.claudeCli)

const MODELS = [
  { value: 'claude-opus-5-5', label: 'Claude Opus 5.5 (mặc định)', short: 'Opus 5.5' },
  { value: 'claude-fable-5-1', label: 'Claude Fable 5.1 (mạnh nhất, đắt nhất)', short: 'Fable 5.1' },
  { value: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (≈½ giá Opus)', short: 'Sonnet 5.5' },
  { value: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (rẻ nhất)', short: 'Haiku 5.5' },
]
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const STEPS = [
  { key: 'writer', label: 'Bộ viết MICRO_DRAMA — model / effort truyền cho runner (--model / --effort; người đọc mới ở bước 7a do runner tự chọn)' },
  { key: 'bridge', label: 'Cầu nối — characters.md định dạng Omni' },
  { key: 'idea', label: 'Gợi ý / cải biên IDEA' },
  { key: 'meta', label: 'Phát hành — gợi ý tiêu đề A/B + hook' },
  { key: 'SPEAKERS', label: 'Omni SPEAKERS — phân loại người nói' },
  { key: 'SPECS', label: 'Omni SPECS — spec nhân vật / địa điểm / đạo cụ' },
  { key: 'BRIEF', label: 'Omni BRIEF — brief phim' },
  { key: 'STAGING', label: 'Omni STAGING — bảng vị trí, design cảnh' },
  { key: 'PLANS', label: 'Omni PLANS — plan từng segment (đắt nhất)' },
  { key: 'FIX', label: 'Omni FIX — sửa plan bị gate từ chối' },
  { key: 'VOICETAGS', label: 'Omni VOICETAGS — tag giọng ElevenLabs' },
  { key: 'SUMMARIES', label: 'Omni SUMMARIES — tóm tắt tiếng Việt' },
  { key: 'CONFLICTS', label: 'Omni CONFLICTS — mâu thuẫn trong kịch bản' },
  { key: 'TRANSLATE', label: 'Omni TRANSLATE — dịch kịch bản sang tiếng Anh' },
  { key: 'INPUT', label: 'Omni INPUT — sửa đầu vào bộ đọc báo lỗi' },
  { key: 'REFS', label: 'Seedance REFS — hồ sơ ảnh tham chiếu' },
  { key: 'CONTRACTS', label: 'Seedance CONTRACTS — scene contract từng cảnh' },
  { key: 'DIRECT', label: 'Seedance DIRECT — đạo diễn (rhythm + shots)' },
  { key: 'READ', label: 'Seedance READ — đọc lại prompt trước khi xuất (SKILL 4b)' },
  { key: 'flow', label: 'Chuyển Seedance → Flow Omni ≤15s (viết lại từng clip)' },
  { key: 'fidelity', label: 'Kiểm độ phủ kịch bản — chấm prompt so với kịch bản (Sonnet là đủ)' },
]

const upd = ref(null)

async function load() {
  s.value = await api.get('/settings')
  s.value.stageModels = s.value.stageModels || {}
  s.value.stageEffort = s.value.stageEffort || {}
  key.value = ''
  api.get('/update', { timeout: 60000, quiet: true }).then((r) => (upd.value = r)).catch(() => {})
}

function suggest() {
  // plan có gate kiểm chặt → Sonnet; tag giọng / tóm tắt (có bộ kiểm riêng) → Haiku; quyết định nghệ thuật giữ model chính.
  // KHÔNG hạ SPEAKERS: thử thật 21/11/2026 — Haiku phân loại sai định dạng, engine dừng ở INPUT, Opus sửa lại tốn ~30× số tiết kiệm.
  Object.assign(s.value.stageModels, {
    PLANS: 'claude-sonnet-5-5', FIX: 'claude-sonnet-5-5',
    VOICETAGS: 'claude-haiku-5-5', SUMMARIES: 'claude-haiku-5-5', fidelity: 'claude-sonnet-5-5',
  })
  Object.assign(s.value.stageEffort, { PLANS: 'medium', FIX: 'medium' })
  ElMessage.info('Đã điền gợi ý. Bộ viết, SPEAKERS, SPECS, BRIEF, STAGING vẫn dùng model chính. Thử trên 1 phim trước rồi so chi phí ở tab Chi phí. Bấm Lưu để áp dụng.')
}

function clearSteps() { s.value.stageModels = {}; s.value.stageEffort = {} }

async function browse() {
  browsing.value = true
  try {
    const r = await api.post('/settings/choose-folder', { current: s.value.deliverRoot }, { timeout: 310000 })
    if (r.path) s.value.deliverRoot = r.path
  } finally { browsing.value = false }
}

async function save() {
  const body = { ...s.value }
  if (key.value) body.apiKey = key.value
  saving.value = true
  try { s.value = await api.put('/settings', body) } finally { saving.value = false }
  ElMessage.success('Đã lưu cài đặt')
  emit('saved')
  emit('update:modelValue', false)
}
</script>
