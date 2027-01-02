<template>
  <el-dialog :model-value="modelValue" title="Quản lý quy chuẩn nội dung" width="900px" top="4vh"
             @update:model-value="$emit('update:modelValue', $event)" @open="load">
    <p class="muted" style="margin-top: 0">
      Mỗi bộ là danh sách luật (một dòng một luật) được đưa cho Claude khi viết kịch bản, khi chạy pipeline và khi kiểm tra vi phạm.
      <b>[Chính thức]</b> = trích từ chính sách / tài liệu của nền tảng; <b>[Kinh nghiệm]</b> = cách dàn cảnh an toàn.
      Gặp prompt bị chặn? Thêm một dòng luật mô tả điều cần tránh vào bộ phù hợp.
    </p>
    <DraftNote :draft="draft" />
    <div class="row" style="align-items: flex-start; flex-wrap: nowrap">
      <div style="width: 260px; flex: none">
        <div v-for="g in groups" :key="g.key" style="margin-bottom: 10px">
          <div class="muted" style="margin: 4px 0">{{ g.label }}</div>
          <div v-for="r in sets.filter((x) => x.group === g.key)" :key="r.id" class="pitem" :class="{ active: r.id === sel?.id }" @click="sel = r">
            {{ r.name }}
          </div>
        </div>
        <el-button size="small" @click="add">+ Thêm bộ quy chuẩn</el-button>
      </div>
      <div v-if="!sel && draft.loading.value" class="muted grow">Đang tải…</div>
      <div v-if="sel" class="grow">
        <el-form label-position="top">
          <div class="row">
            <el-form-item label="Tên" class="grow"><el-input v-model="sel.name" /></el-form-item>
            <el-form-item label="Nhóm">
              <el-select v-model="sel.group" style="width: 150px" :disabled="sel.builtin">
                <el-option v-for="g in groups" :key="g.key" :label="g.label" :value="g.key" />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item label="Mô tả"><el-input v-model="sel.description" /></el-form-item>
          <el-form-item label="Luật (mỗi dòng một luật)">
            <el-input v-model="sel.rules" type="textarea" :rows="16" class="mono" />
          </el-form-item>
        </el-form>
        <div class="row">
          <el-button v-if="sel.builtin" @click="reset">Khôi phục bản gốc</el-button>
          <el-popconfirm v-else title="Xóa bộ quy chuẩn này?" @confirm="remove">
            <template #reference><el-button type="danger" plain>Xóa</el-button></template>
          </el-popconfirm>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="$emit('update:modelValue', false)">Đóng</el-button>
      <el-button type="primary" @click="save">Lưu</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import DraftNote from './DraftNote.vue'
import { useDraft } from '../drafts'

defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue', 'saved'])
const groups = [
  { key: 'platform', label: 'Nền tảng tạo video' },
  { key: 'genre', label: 'Loại video' },
  { key: 'technique', label: 'Kỹ thuật cảnh' },
  { key: 'market', label: 'Thị trường (tạo hình nhân vật / bối cảnh)' },
  { key: 'custom', label: 'Tự thêm' },
]
const sets = ref([])
const sel = ref(null)

// nháp giữ cả danh sách bộ quy chuẩn (ô chung của app, không theo dự án)
const draft = useDraft('', 'rules', () => JSON.stringify(sets.value), (t) => {
  const i = sets.value.indexOf(sel.value)
  sets.value = JSON.parse(t)
  sel.value = sets.value[i] || sets.value[0] || null
})

async function load() {
  draft.flush()
  const saved = await api.get('/rules')
  sets.value = saved
  sel.value = saved[0] || null
  await draft.load(JSON.stringify(saved))
}

function add() {
  const r = { id: '', name: 'Quy chuẩn mới', group: 'custom', description: '', rules: '- [Kinh nghiệm] ', builtin: false }
  sets.value.push(r)
  sel.value = r
}

function remove() {
  sets.value = sets.value.filter((x) => x !== sel.value)
  sel.value = sets.value[0] || null
}

async function reset() {
  const id = sel.value.id
  const fresh = await api.post(`/rules/${id}/reset`)
  const one = fresh.find((x) => x.id === id)
  const before = sets.value.find((x) => x.id === id)
  if (before && JSON.stringify(before) !== JSON.stringify(one) && !await draft.stash()) { // chưa cất được chữ đang có thì không thay nó
    draft.savedAs(JSON.stringify(fresh))
    ElMessage.warning('Bản gốc đã được khôi phục, nhưng ô vẫn giữ chữ của bạn vì chưa cất được thành bản nháp. Chép ra rồi bấm lại.')
    return
  }
  sets.value = sets.value.map((x) => (x.id === id ? one : x)) // các bộ khác có thể đang sửa dở: giữ nguyên trong ô
  sel.value = sets.value.find((x) => x.id === id)
  draft.savedAs(JSON.stringify(fresh))
  ElMessage.success('Đã khôi phục bản gốc')
  emit('saved', fresh)
}

async function save() {
  const id = sel.value?.id
  sets.value = await api.put('/rules', sets.value)
  sel.value = sets.value.find((x) => x.id === id) || sets.value[sets.value.length - 1]
  draft.savedAs(JSON.stringify(sets.value))
  ElMessage.success('Đã lưu quy chuẩn')
  emit('saved', sets.value)
}
</script>
