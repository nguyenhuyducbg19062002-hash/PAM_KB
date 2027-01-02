<template>
  <div>
    <!-- Visual Bible theo series -->
    <div class="card">
      <div class="row">
        <b>🎭 Visual Bible theo series</b>
        <span class="muted">Giữ đồng nhất nhân vật giữa các phim cùng series: cầu nối dùng lại nguyên Visual/Voice đã duyệt (khuôn mặt đã qua bộ lọc Flow), ảnh đã duyệt được chép sang để xem lại.</span>
      </div>
      <div class="row" style="margin-top: 8px">
        <el-select v-model="project.series" filterable allow-create clearable placeholder="Tên series (trống = phim lẻ)" style="width: 280px" @change="saveSeries">
          <el-option v-for="s in b.seriesList || []" :key="s" :label="s" :value="s" />
        </el-select>
        <el-button :disabled="!project.series" @click="saveBible">💾 Lưu nhân vật + ảnh của phim này vào bible</el-button>
        <el-button :disabled="!b.bible || !project.deliveredTo" @click="copyImages">🖼 Chép ảnh đã duyệt (trùng ID) sang “Ảnh chờ duyệt/từ bible”</el-button>
      </div>
      <div class="muted" style="margin-top: 6px">
        Lưu sau khi đã duyệt ảnh reference (thư mục giao → <code>Ảnh tham chiếu</code>) và characters.md đầu vào Omni (tab ②).
        Ảnh chép sang chỉ để xem: số thứ tự trong ID có thể khác giữa các phim — kiểm rồi mới chuyển vào <code>Ảnh tham chiếu</code>.
      </div>
      <div v-if="copied" class="ok-box">Đã chép {{ copied.copied.length }} ảnh: {{ copied.copied.join(', ') || '(không có ID trùng)' }} → {{ copied.to }}</div>
      <el-table v-if="b.bible" :data="b.bible.characters" size="small" border style="margin-top: 8px" max-height="320">
        <el-table-column prop="id" label="Id" width="150" />
        <el-table-column label="Nhân vật" width="170"><template #default="{ row }">{{ row.name }} — {{ row.age }}</template></el-table-column>
        <el-table-column prop="visual" label="Visual (đã duyệt)" min-width="320" show-overflow-tooltip />
        <el-table-column prop="voice" label="Voice" min-width="160" show-overflow-tooltip />
        <el-table-column prop="fromProject" label="Từ phim" width="150" show-overflow-tooltip />
      </el-table>
      <div v-if="b.bible" class="muted" style="margin-top: 4px">{{ b.bible.characters.length }} nhân vật · {{ b.bible.images.length }} ảnh trong bible.</div>
    </div>

    <!-- Metadata phát hành theo tập -->
    <div class="card">
      <div class="row">
        <b>📣 Phát hành theo tập</b>
        <span class="muted">Đọc từ kịch bản đã duyệt (không tốn token). Không đổi kịch bản — chỉ để cắt bản ngắn, chọn tiêu đề / thumbnail, chạy A/B.</span>
        <span class="grow"></span>
        <el-button size="small" @click="load">↻ Đọc lại</el-button>
        <el-button size="small" type="primary" :loading="running" :disabled="!meta.episodes?.length || !(project.ruleIds || []).length" @click="suggest">✨ Gợi ý tiêu đề A/B + hook (1 lượt Claude)</el-button>
        <a class="dl" :href="`/api/projects/${id}/episodes.csv`">⬇ CSV</a>
      </div>
      <div class="muted" style="margin-top: 4px">Nguồn: {{ meta.source || '—' }}. Segment đầu / cuối có khi Omni đã chia segment (STT trong bộ 6 file) — segment đầu là ứng viên “3 giây đầu” cho bản cắt TikTok/Reels, segment cuối là End Hook.</div>
      <div v-if="jobId" style="margin-top: 8px"><JobLog :job-id="jobId" height="160px" @update="(j) => (running = ['RUNNING', 'WAITING_USER'].includes(j.status))" @finished="load" /></div>
      <div v-if="!meta.episodes?.length" class="muted" style="padding: 16px 0">Chưa đọc được tập nào (cần dòng <code># EPISODE N — "TITLE"</code> trong kịch bản).</div>
      <div v-for="e in meta.episodes || []" :key="e.id" class="ep">
        <div class="row">
          <b>{{ e.id }}</b><span>“{{ e.title }}”</span>
          <span class="muted">~{{ e.estMinutes }} phút{{ e.firstSegment ? ` · segment ${e.firstSegment}–${e.lastSegment} (${e.segmentCount})` : '' }}</span>
          <el-tag v-if="e.openingHookType" size="small" effect="plain">mở: {{ e.openingHookType }}</el-tag>
          <el-tag v-if="e.endHookType" size="small" effect="plain" type="warning">cuối: {{ e.endHookType }}</el-tag>
          <el-tag v-if="e.finalEpisode" size="small" type="success">tập cuối</el-tag>
        </div>
        <div class="line"><span class="lbl">Mở</span> <code>{{ e.openingHeading }}</code> {{ e.openingAction }}</div>
        <div class="line"><span class="lbl">End Hook</span> {{ e.endHook || (e.finalEpisode ? 'END' : '—') }}</div>
        <div v-if="e.thumbnailMoment" class="line"><span class="lbl">Thumbnail</span> {{ e.thumbnailMoment }}</div>
        <div v-if="e.note" class="line muted"><span class="lbl">Ghi chú</span> {{ e.note }}</div>
        <div v-if="e.titleVariants?.length" class="line">
          <span class="lbl">Tiêu đề A/B</span>
          <el-radio-group :model-value="e.chosenTitle" size="small" @change="(v) => choose(e, v)">
            <el-radio v-for="t in [e.title, ...e.titleVariants]" :key="t" :value="t">{{ t }}</el-radio>
          </el-radio-group>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import JobLog from './JobLog.vue'

const props = defineProps({ id: String, project: Object, save: Function })
const b = ref({})
const meta = ref({})
const copied = ref(null)
const jobId = ref('')
const running = ref(false)

async function load() {
  const [bb, mm] = await Promise.all([api.get(`/projects/${props.id}/bible`), api.get(`/projects/${props.id}/episodes`)])
  b.value = bb
  meta.value = mm
}
async function saveSeries() { await props.save(); b.value = await api.get(`/projects/${props.id}/bible`) }
async function saveBible() {
  b.value = await api.post(`/projects/${props.id}/bible/save`)
  ElMessage.success(`Đã lưu vào bible “${props.project.series}”: ${b.value.bible.characters.length} nhân vật, ${b.value.bible.images.length} ảnh`)
}
async function copyImages() { const r = await api.post(`/projects/${props.id}/bible/copy-images`); copied.value = r; b.value = r }
async function suggest() { const j = await api.post(`/projects/${props.id}/episodes/suggest`); jobId.value = j.id; running.value = true }
async function choose(e, v) { meta.value = await api.put(`/projects/${props.id}/episodes/${e.id}/choose`, { title: v }) }

onMounted(load)
defineExpose({ refresh: load })
</script>

<style scoped>
.ep { border-top: 1px solid var(--line); padding: 10px 0; }
.line { font-size: 13px; margin-top: 4px; line-height: 1.5; }
.lbl { display: inline-block; min-width: 86px; color: var(--muted); font-size: 12px; }
.dl { font-size: 13px; color: var(--accent); text-decoration: none; }
.ok-box { background: #f0fdf4; border: 1px solid #86efac; border-radius: 6px; padding: 6px 10px; font-size: 12.5px; color: #166534; margin-top: 8px; }
</style>
