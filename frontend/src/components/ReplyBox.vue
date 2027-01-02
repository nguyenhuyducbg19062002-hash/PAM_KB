<template>
  <div class="reply">
    <DraftNote :draft="draft" />
    <div class="row">
      <el-input v-model="text" class="grow" type="textarea" :rows="2" :placeholder="draft.hint('Trả lời…')" />
      <el-button type="primary" :loading="sending" :disabled="!text.trim()" @click="send">Gửi</el-button>
    </div>
  </div>
</template>

<script setup>
// Ô trả lời một câu hỏi của Claude, gửi kèm ID câu hỏi; câu đã hết hạn sẽ bị backend từ chối (báo lỗi), không bị gán nhầm sang câu khác
import { onMounted, ref } from 'vue'
import api from '../api'
import { replyKey, useDraft } from '../drafts'
import DraftNote from './DraftNote.vue'

const props = defineProps({ jobId: String, project: String, questionId: String, kind: String, stage: String, question: String })
const text = ref('')
const sending = ref(false)
// nháp gắn với bước + câu hỏi, không gắn mã việc: app tắt rồi chạy tiếp thì Claude hỏi lại trong một việc mới
const { key, near } = replyKey(props.kind || '', props.stage, props.question || '')
const draft = useDraft(props.project, key, () => text.value, (t) => { text.value = t }, near)

async function send() {
  sending.value = true
  try {
    await api.post(`/jobs/${props.jobId}/answer`, { questionId: props.questionId, text: text.value.trim() })
    text.value = '' // chỉ xóa ô khi gửi được
  } finally { sending.value = false }
}
onMounted(() => draft.load(''))
</script>

<style scoped>
.reply { width: 100%; }
</style>
