<template>
  <div class="card">
    <div class="row">
      <b>💰 Chi phí & kinh tế đơn vị</b>
      <span class="muted">Mỗi lượt gọi Claude được ghi ngay vào <code>cost-ledger.jsonl</code> (app tắt giữa chừng cũng không mất số).
        {{ c.notional ? 'Chế độ gói Claude: $ là giá quy đổi theo API, không phải tiền bị trừ.' : '' }}</span>
      <span class="grow"></span>
      <el-button size="small" @click="load">↻</el-button>
    </div>
    <div class="kpis">
      <div><div class="big">${{ (c.usd || 0).toFixed(2) }}</div><div class="muted">token ({{ c.calls || 0 }} lượt gọi)</div></div>
      <div><div class="big">{{ m(c.in) }} / {{ m(c.out) }}</div><div class="muted">token vào / ra</div></div>
      <div><div class="big">{{ m(c.cacheRead) }}</div><div class="muted">token đọc cache</div></div>
      <div><div class="big">{{ c.renderCreditUsd ? '$' + (c.renderUsd || 0).toFixed(2) : (c.renderCredits || 0) + ' cr' }}</div><div class="muted">render{{ c.renderCreditUsd ? '' : ' (chưa nhập giá credit)' }}</div></div>
      <div><div class="big">{{ c.videoMinutes ? c.videoMinutes.toFixed(1) : '—' }}</div><div class="muted">phút video</div></div>
      <div><div class="big">{{ c.totalUsdPerMinute == null ? '—' : '$' + c.totalUsdPerMinute.toFixed(2) }}</div><div class="muted">tổng $ / phút phim</div></div>
    </div>
    <el-tabs v-model="tab">
      <el-tab-pane label="Theo bước" name="stage"><Tbl :rows="c.byStage" /></el-tab-pane>
      <el-tab-pane label="Theo model" name="model"><Tbl :rows="c.byModel" /></el-tab-pane>
      <el-tab-pane label="Theo đơn vị việc (tập / cảnh)" name="unit"><Tbl :rows="c.byUnit" /></el-tab-pane>
      <el-tab-pane label="Theo luồng" name="kind"><Tbl :rows="c.byKind" /></el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { h, onMounted, ref } from 'vue'
import { ElTable, ElTableColumn } from 'element-plus'
import api from '../api'

const props = defineProps({ id: String })
const c = ref({})
const tab = ref('stage')
const m = (n) => (!n ? '0' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n))

const Tbl = (p) => h(ElTable, { data: p.rows || [], size: 'small', maxHeight: 380, border: true }, () => [
  h(ElTableColumn, { prop: 'key', label: 'Mục', minWidth: 260 }),
  h(ElTableColumn, { label: '$', width: 90 }, { default: ({ row }) => '$' + row.usd.toFixed(2) }),
  h(ElTableColumn, { label: 'Vào', width: 90 }, { default: ({ row }) => m(row.in) }),
  h(ElTableColumn, { label: 'Ra', width: 90 }, { default: ({ row }) => m(row.out) }),
  h(ElTableColumn, { label: 'Cache', width: 90 }, { default: ({ row }) => m(row.cacheRead) }),
  h(ElTableColumn, { prop: 'calls', label: 'Lượt', width: 70 }),
])
Tbl.props = ['rows']

async function load() { c.value = await api.get(`/projects/${props.id}/costs`) }
onMounted(load)
defineExpose({ refresh: load })
</script>

<style scoped>
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 10px 0; }
.kpis > div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
.big { font-size: 20px; font-weight: 700; }
</style>
