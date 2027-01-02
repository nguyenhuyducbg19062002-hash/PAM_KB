<template>
  <div v-if="draft.problem.value" class="draft-note bad" role="alert">⚠ Chữ trong ô này chưa giữ lại được: {{ draft.problem.value }}</div>
  <div v-if="draft.note.value" ref="box" class="draft-note">
    📝 Đây là bản nháp chưa lưu, gõ lúc {{ when(draft.note.value.at) }}.
    <el-button v-if="save" link type="primary" @click="save">Lưu</el-button>
    <el-popconfirm title="Bỏ bản nháp, quay về bản đã lưu?" @confirm="draft.discard()">
      <template #reference><el-button link type="danger">Bỏ bản nháp</el-button></template>
    </el-popconfirm>
  </div>
  <div v-if="list.length" ref="oldBox" class="draft-note">
    📝 Còn {{ list.length === 1 ? 'một' : list.length }} bản nháp khác của ô này, {{ list.length === 1 ? 'gõ' : 'mới nhất gõ' }} lúc {{ when(list[0].at) }}.
    <el-button link type="primary" @click="pick = 0; open = true">Xem bản nháp</el-button>
    <el-dialog v-model="open" title="Bản nháp khác của ô này" width="min(760px, 94vw)" append-to-body>
      <div v-if="list.length > 1" class="versions">
        <button v-for="(o, i) in list" :key="o.key" type="button" :class="{ on: i === at }" @click="pick = i"><b>{{ when(o.at) }}</b><span>{{ readable(draft.key, o.text).trim().slice(0, 60) }}</span></button>
      </div>
      <el-input :model-value="cur ? readable(draft.key, cur.text) : ''" class="mono" type="textarea" :rows="list.length > 1 ? 12 : 18" readonly />
      <template #footer>
        <el-popconfirm title="Xóa hẳn bản nháp này?" @confirm="draft.dropOther(cur)">
          <template #reference><el-button type="danger" plain>Xóa bản này</el-button></template>
        </el-popconfirm>
        <el-button @click="open = false">Đóng</el-button>
        <el-button type="primary" @click="open = false; draft.take(cur)">Dùng bản nháp này</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
// Câu báo đi kèm một ô soạn có giữ nháp (drafts.js)
import { computed, nextTick, ref, watch } from 'vue'
import { arrival, readable } from '../drafts'

const props = defineProps({ draft: { type: Object, required: true }, save: Function })
const open = ref(false)
const pick = ref(0)
const list = computed(() => props.draft.others.value)
const at = computed(() => Math.min(pick.value, list.value.length - 1))
const cur = computed(() => list.value[at.value])
watch(() => props.draft.tidy.value, () => { pick.value = 0; open.value = true })
const box = ref(null)
const oldBox = ref(null)
watch(() => props.draft.note.value || list.value.length, async (v) => {
  if (!v || !arrival.fresh) return
  arrival.fresh = false
  await nextTick()
  setTimeout(() => (box.value || oldBox.value)?.scrollIntoView({ block: 'center' }), 300) // chờ các khối phía trên tải xong
}, { immediate: true })
const when = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
</script>

<style scoped>
.draft-note { background: #eff6ff; border: 1px solid #93c5fd; border-radius: 6px; padding: 6px 12px; font-size: 13px; color: #1e3a8a; margin-bottom: 8px; width: 100%; line-height: 1.6; }
.draft-note.bad { background: #fef2f2; border-color: #fca5a5; color: #991b1b; }
.versions { display: flex; flex-direction: column; gap: 4px; max-height: 190px; overflow: auto; margin-bottom: 10px; }
.versions button { display: flex; gap: 10px; text-align: left; border: 1px solid var(--line); background: #fff; border-radius: 6px; padding: 6px 10px; font: inherit; font-size: 13px; cursor: pointer; color: var(--ink); }
.versions button.on { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
.versions b { flex: none; }
.versions span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-2); }
</style>
