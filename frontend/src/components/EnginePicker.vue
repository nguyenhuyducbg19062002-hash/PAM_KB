<template>
  <div class="engine-picker">
    <div class="ep-cards">
      <button v-for="e in ENGINES" :key="e.key" type="button" class="ep-card" :class="{ on: modelValue === e.key, locked: disabled && modelValue !== e.key }"
              :disabled="disabled && modelValue !== e.key" @click="pick(e.key)">
        <span class="ep-tally" />
        <span class="ep-name">{{ e.name }}</span>
        <span class="ep-sub">{{ e.sub }}</span>
        <span class="ep-specs"><b>{{ e.max }}s</b> / clip · {{ e.images }}</span>
      </button>
    </div>
    <div class="ep-dur">
      <span class="ep-dur-label">Thời lượng mỗi prompt (1 prompt = 1 clip)</span>
      <div class="chips">
        <button v-for="s in durations" :key="s" type="button" class="chip" :class="{ on: s === seconds }" :disabled="durLocked" @click="$emit('update:seconds', s)">
          {{ s === max && modelValue === 'OMNI' ? 'Tự động ≤ ' + s + 's' : s + 's' }}
        </button>
      </div>
      <span v-if="durLocked && lockHint" class="muted">{{ lockHint }}</span>
    </div>
    <div class="ep-note">{{ note }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: 'OMNI' },
  seconds: { type: Number, default: 0 },
  disabled: Boolean,
  durLocked: Boolean,
  lockHint: String,
})
const emit = defineEmits(['update:modelValue', 'update:seconds'])
const ENGINES = [
  { key: 'OMNI', name: 'Omni', sub: 'Nhánh B · Google Flow', max: 15, images: '6 file giao', durations: [15, 14, 13, 12, 11, 10] },
  { key: 'SEEDANCE_888', name: 'Seedance 888API', sub: '30 ảnh tham chiếu', max: 30, images: '2 file Excel', durations: [30, 25, 20] },
  { key: 'SEEDANCE_HAPPYWAN', name: 'Seedance Happywan', sub: '50 ảnh tham chiếu', max: 45, images: '2 file Excel', durations: [45, 40, 35, 30] },
]
const cur = computed(() => ENGINES.find((e) => e.key === props.modelValue) || ENGINES[0])
const max = computed(() => cur.value.max)
const durations = computed(() => cur.value.durations)
const note = computed(() => props.modelValue === 'OMNI'
  ? 'Omni giữ nguyên như trước: segment ≤ 15s, giới hạn ký tự theo engine.'
  : 'Seedance: tối đa 4 cảnh trong 1 clip · clip được nối qua tập · không giới hạn ký tự prompt.')
function pick(k) {
  if (props.disabled || k === props.modelValue) return
  emit('update:modelValue', k)
  emit('update:seconds', ENGINES.find((e) => e.key === k).max)
}
</script>

<style scoped>
.engine-picker { display: flex; flex-direction: column; gap: 12px; }
.ep-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ep-card { position: relative; text-align: left; border: 1px solid var(--line); background: var(--panel); border-radius: var(--r-md);
  padding: 12px 14px 12px 28px; cursor: pointer; display: flex; flex-direction: column; gap: 2px; font: inherit; color: var(--ink);
  transition: border-color .15s, box-shadow .15s, transform .15s; }
.ep-card:hover:not(:disabled) { border-color: var(--ink-3); transform: translateY(-1px); }
.ep-card.on { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.ep-card:disabled { cursor: not-allowed; opacity: .45; }
.ep-tally { position: absolute; left: 12px; top: 17px; width: 8px; height: 8px; border-radius: 50%; background: var(--line-2); }
.ep-card.on .ep-tally { background: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.ep-name { font-family: var(--font-display); font-weight: 600; font-size: 15px; letter-spacing: .01em; }
.ep-sub { font-size: 12px; color: var(--ink-3); }
.ep-specs { font-size: 12px; color: var(--ink-2); margin-top: 4px; font-variant-numeric: tabular-nums; }
.ep-dur { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ep-dur-label { font-size: 12.5px; color: var(--ink-2); font-weight: 600; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; }
.chip { border: 1px solid var(--line); background: var(--panel); border-radius: 999px; padding: 4px 12px; font: inherit; font-size: 12.5px;
  cursor: pointer; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.chip:hover:not(:disabled) { border-color: var(--ink-3); }
.chip.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.chip:disabled { cursor: not-allowed; opacity: .55; }
.ep-note { font-size: 12px; color: var(--ink-3); }
@media (max-width: 900px) { .ep-cards { grid-template-columns: 1fr; } }
</style>
