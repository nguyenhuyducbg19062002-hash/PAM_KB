<template>
  <div v-if="msg" class="upd" :class="kind">
    <span>{{ msg }}</span>
    <span class="grow" />
    <el-button v-if="u && u.available && u.canInstall && !installing" size="small" type="primary" :disabled="u.busy" @click="install(false)">
      ⬇ Cập nhật ngay
    </el-button>
  </div>
</template>

<script setup>
// Tự cập nhật (31/12/2026): mỗi lần dev đẩy lên main, GitHub Actions đăng bản mới (Release). Hỏi lúc mở app và mỗi 30 phút;
// có bản mới + bật "Tự cập nhật" + không có tác vụ đang chạy → tự tải và cài (app tắt rồi tự mở lại). Đang có tác vụ → chờ, hỏi lại mỗi 2 phút.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import api from '../api'

const u = ref(null)
const msg = ref('')
const kind = ref('info')
const installing = ref(false)
let timer = null

function schedule(ms) {
  clearTimeout(timer)
  timer = setTimeout(check, ms)
}

async function check() {
  try {
    u.value = await api.get('/update', { timeout: 60000, quiet: true })
  } catch {
    schedule(30 * 60000)
    return
  }
  const s = u.value
  if (!s.available || !s.canInstall) { msg.value = ''; schedule(30 * 60000); return }
  if (s.busy) {
    kind.value = 'info'
    msg.value = `Có bản mới ${s.latest} (đang dùng ${s.current}) — ${s.autoUpdate ? 'sẽ tự cập nhật khi các tác vụ đang chạy xong' : 'bấm Cập nhật khi các tác vụ xong'}.`
    schedule(2 * 60000)
    return
  }
  if (s.autoUpdate) { await install(true); return }
  kind.value = 'info'
  msg.value = `Có bản mới ${s.latest} (đang dùng ${s.current}).`
  schedule(30 * 60000)
}

async function install(auto) {
  installing.value = true
  kind.value = 'info'
  msg.value = `${auto ? 'Tự cập nhật: ' : ''}đang tải bản ${u.value.latest}… app sẽ tự tắt rồi mở lại.`
  try {
    const r = await api.post('/update/install', {}, { timeout: 40 * 60000, quiet: true })
    msg.value = r.message
  } catch (e) {
    installing.value = false
    kind.value = 'warn'
    msg.value = 'Chưa cập nhật được: ' + (e?.response?.data?.error || e.message || e)
    schedule(30 * 60000)
  }
}

onMounted(() => schedule(5000))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.upd { display: flex; align-items: center; gap: 10px; padding: 8px 14px; margin-bottom: 12px; border-radius: 8px; font-size: 13px; }
.upd.info { background: #eff6ff; color: #1e3a8a; border: 1px solid #bfdbfe; }
.upd.warn { background: #fff7ed; color: #9a3412; border: 1px solid #fed7aa; }
.grow { flex: 1; }
</style>
