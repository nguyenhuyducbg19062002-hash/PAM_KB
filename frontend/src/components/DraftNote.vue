<template>
  <div v-if="draft.problem.value" class="draft-note bad" role="alert">⚠ Chữ trong ô này chưa giữ lại được: {{ draft.problem.value }}</div>
  <div v-if="draft.note.value" ref="box" class="draft-note">
    📝 Đây là bản nháp chưa lưu, gõ lúc {{ when(draft.note.value.at) }}.
    <el-button v-if="save" link type="primary" @click="save">Lưu</el-button>
    <el-popconfirm title="Bỏ bản nháp, quay về bản đã lưu?" @confirm="draft.discard()">
      <template #reference><el-button link type="danger">Bỏ bản nháp</el-button></template>
    </el-popconfirm>
  </div>
  <div v-if="draft.older.value" ref="oldBox" class="draft-note">
    📝 Còn một bản nháp khác của ô này, gõ lúc {{ when(draft.older.value.at) }}.
    <el-button link type="primary" @click="open = true">Xem bản nháp</el-button>
    <el-popconfirm title="Xóa hẳn bản nháp này?" @confirm="draft.dropOlder()">
      <template #reference><el-button link type="danger">Xóa bản nháp</el-button></template>
    </el-popconfirm>
    <el-dialog v-model="open" title="Bản nháp khác của ô này" width="min(760px, 94vw)" append-to-body>
      <el-input :model-value="draft.older.value.text" class="mono" type="textarea" :rows="18" readonly />
      <template #footer>
        <el-button @click="open = false">Đóng</el-button>
        <el-button type="primary" @click="open = false; draft.takeOlder()">Dùng bản nháp này</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
// Câu báo đi kèm một ô soạn có giữ nháp (drafts.js)
import { nextTick, ref, watch } from 'vue'
import { arrival } from '../drafts'

const props = defineProps({ draft: { type: Object, required: true }, save: Function })
const open = ref(false)
const box = ref(null)
const oldBox = ref(null)
watch(() => props.draft.note.value || props.draft.older.value, async (v) => {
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
</style>
