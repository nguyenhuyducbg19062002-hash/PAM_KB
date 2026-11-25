<template>
  <el-dialog :model-value="modelValue" title="🎥 Bảng góc máy" width="1180px" top="3vh"
             @update:model-value="$emit('update:modelValue', $event)" @open="load">
    <p class="muted" style="margin-top: 0">
      AI <b>không tự chọn góc quay</b>. Mỗi cut AI chỉ ghi <b>tình huống</b> (mã ở cột đầu); engine tự điền cỡ cảnh / chuyển động / độ rung
      theo dòng đó (giá trị đầu tiên, hoặc "static" nếu dòng có) và <b>chặn</b> mọi giá trị ngoài dòng.
      Vị trí máy: A = toàn cảnh · B/C = qua vai · D/E = cận từng người · I = cận đồ vật · new = vị trí riêng.
      Bảng áp dụng cho <b>phim mới</b> (phim đã có plan giữ bảng cũ).
      <el-tag v-if="data" size="small" :type="data.customized ? 'warning' : 'info'">{{ data.customized ? 'Bảng của bạn' : 'Bảng gốc của engine' }}</el-tag>
    </p>
    <div v-if="!g" class="muted">Engine đang dùng chưa có bảng góc máy (production-template/source/camera-grammar.json).</div>
    <template v-else>
      <div class="row" style="gap: 16px; margin-bottom: 8px">
        <span>Máy chuyển động chỉ trên cut từ <el-input-number v-model="g.rules.moveMinSeconds" :min="1" :max="9" size="small" /> giây</span>
        <span>Tối đa <el-input-number v-model="g.rules.maxMovesPerSegment" :min="0" :max="5" size="small" /> cut chuyển động / segment</span>
        <span>Hai cut liền nhau cùng vị trí + cỡ cảnh:
          <el-select v-model="g.rules.sameFramingAdjacent" size="small" style="width: 120px">
            <el-option label="Cảnh báo" value="warn" /><el-option label="Bỏ qua" value="off" />
          </el-select>
        </span>
      </div>
      <el-table :data="g.types" size="small" border max-height="62vh">
        <el-table-column label="Mã (shotType)" width="170">
          <template #default="{ row }"><el-input v-model="row.id" size="small" class="mono" @blur="row.id = row.id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')" /></template>
        </el-table-column>
        <el-table-column label="Tình huống (tiếng Việt)" width="170">
          <template #default="{ row }"><el-input v-model="row.vi" size="small" /></template>
        </el-table-column>
        <el-table-column label="Khi nào (tiếng Anh, AI đọc)" min-width="170">
          <template #default="{ row }"><el-input v-model="row.when" size="small" /></template>
        </el-table-column>
        <el-table-column label="Cỡ cảnh" width="150">
          <template #default="{ row }"><el-select v-model="row.sizes" multiple size="small"><el-option v-for="v in data.sizes" :key="v" :value="v" /></el-select></template>
        </el-table-column>
        <el-table-column label="Chuyển động máy" width="160">
          <template #default="{ row }"><el-select v-model="row.cameras" multiple size="small"><el-option v-for="v in data.cameras" :key="v" :value="v" /></el-select></template>
        </el-table-column>
        <el-table-column label="Độ rung" width="130">
          <template #default="{ row }"><el-select v-model="row.stability" multiple size="small"><el-option v-for="v in data.stability" :key="v" :value="v" /></el-select></template>
        </el-table-column>
        <el-table-column label="Vị trí máy" width="130">
          <template #default="{ row }"><el-select v-model="row.roles" multiple size="small"><el-option v-for="v in data.roles" :key="v" :value="v" /></el-select></template>
        </el-table-column>
        <el-table-column label="Góc" width="90">
          <template #default="{ row }">
            <el-select v-model="row.height" size="small" clearable placeholder="—"><el-option label="thấp" value="low" /><el-option label="cao" value="high" /></el-select>
          </template>
        </el-table-column>
        <el-table-column width="50">
          <template #default="{ $index }"><el-button size="small" text type="danger" @click="g.types.splice($index, 1)">✕</el-button></template>
        </el-table-column>
      </el-table>
      <el-button size="small" style="margin-top: 8px" @click="add">+ Thêm tình huống</el-button>
    </template>
    <template #footer>
      <el-popconfirm title="Bỏ bảng của bạn, quay về bảng gốc của engine?" @confirm="reset">
        <template #reference><el-button :disabled="!data?.customized">Về bảng gốc</el-button></template>
      </el-popconfirm>
      <el-button @click="$emit('update:modelValue', false)">Đóng</el-button>
      <el-button type="primary" :disabled="!g" @click="save">Lưu</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'

defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])

const data = ref(null)
const g = computed(() => data.value?.grammar || null)

function normalize(d) {
  if (d?.grammar) d.grammar.rules = { moveMinSeconds: 3, maxMovesPerSegment: 1, sameFramingAdjacent: 'warn', ...(d.grammar.rules || {}) }
  return d
}
async function load() { data.value = normalize(await api.get('/camera-grammar')) }
function add() {
  g.value.types.push({ id: 'NEW_TYPE', vi: '', when: '', sizes: ['medium'], cameras: ['static'], stability: ['stable'], roles: ['B', 'C'] })
}
async function save() {
  for (const t of g.value.types) if (!t.height) delete t.height
  data.value = normalize(await api.put('/camera-grammar', g.value))
  ElMessage.success('Đã lưu bảng góc máy — áp dụng cho phim mới')
}
async function reset() {
  data.value = normalize(await api.post('/camera-grammar/reset'))
  ElMessage.success('Đã quay về bảng gốc')
}
</script>
