<template>
  <div class="upd">
    <el-badge :is-dot="!!(u && u.available)" class="upd-badge">
      <el-button :type="u && u.available ? 'success' : 'default'" :loading="checking || installing" style="width: 100%" @click="onClick">
        {{ installing ? 'Đang cập nhật…' : u && u.available ? `⬇ Cập nhật lên ${u.latest}` : '🔄 Kiểm tra cập nhật' }}
      </el-button>
    </el-badge>
    <div class="upd-line">{{ line }}</div>
  </div>
</template>

<script setup>
// Cập nhật (31/12/2026): mỗi lần dev đẩy lên main, GitHub Actions đăng bản mới (Release). App hỏi lúc mở và mỗi 30 phút;
// có bản mới thì thông báo + nút này sáng lên; bấm → xác nhận → tải, cài, app tắt rồi tự mở lại.
// Cài đặt "Tự cập nhật" bật thì khỏi bấm: tự cài khi không có tác vụ nào đang chạy.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessageBox, ElNotification } from 'element-plus'
import api, { updating } from '../api'

const u = ref(null)
const checking = ref(false)
const installing = ref(false)
const status = ref('')
let timer = null
let told = ''

const line = computed(() => {
  if (status.value) return status.value
  if (!u.value) return ''
  const s = u.value
  if (s.error) return `Bản ${s.current} · không hỏi được GitHub`
  if (s.available) return `Đang dùng ${s.current}${s.busy ? ' · có tác vụ đang chạy' : ''}`
  if (!s.canInstall) return `Bản ${s.current} (${s.current === 'dev' ? 'chạy từ mã nguồn' : 'không cài đè được'})`
  return `Bản ${s.current} · mới nhất`
})

function schedule(ms) {
  clearTimeout(timer)
  timer = setTimeout(() => check(false), ms)
}

async function check(manual) {
  checking.value = manual
  try {
    u.value = await api.get('/update', { timeout: 60000, quiet: true })
  } catch {
    if (manual) status.value = 'Không kiểm tra được — thử lại sau.'
    schedule(30 * 60000)
    return
  } finally {
    checking.value = false
  }
  status.value = ''
  const s = u.value
  if (s.available && s.canInstall) {
    if (s.autoUpdate && !s.busy) { await install(); return }
    if (told !== s.latest) {
      told = s.latest
      ElNotification({ title: `Có bản mới ${s.latest}`, type: 'success', duration: 0,
        message: `Dev vừa đẩy bản mới (đang dùng ${s.current}). Bấm “⬇ Cập nhật” ở thanh bên trái${s.busy ? ' khi các tác vụ đang chạy xong' : ''}.` })
    }
  } else if (manual) {
    status.value = s.error ? s.error : s.why ? s.why : `Đang dùng bản mới nhất (${s.current}).`
  }
  schedule(s.available && s.busy ? 2 * 60000 : 30 * 60000)
}

async function onClick() {
  const s = u.value
  if (!s || !s.available) return check(true)
  if (!s.canInstall) { status.value = s.why || 'Không cài đè được bản này.'; return }
  if (s.busy) { status.value = 'Đang có tác vụ chạy — chờ xong (hoặc bấm Dừng) rồi cập nhật.'; return }
  try {
    await ElMessageBox.confirm(
      `Cập nhật từ ${s.current} lên ${s.latest}? App sẽ tải bộ cài, tự tắt rồi mở lại (khoảng 1–3 phút). Dự án và phim đã chạy được giữ nguyên.\n\n${(s.notes || '').slice(0, 600)}`,
      'Cập nhật PAM Studio', { confirmButtonText: 'Cập nhật', cancelButtonText: 'Để sau', type: 'info' })
  } catch { return }
  await install()
}

async function install() {
  installing.value = true
  status.value = `Đang tải bản ${u.value.latest}…`
  try {
    const r = await api.post('/update/install', {}, { timeout: 40 * 60000, quiet: true })
    status.value = r.message
    updating.value = true
  } catch (e) {
    installing.value = false
    status.value = 'Chưa cập nhật được: ' + (e?.response?.data?.error || e.message || e)
    schedule(30 * 60000)
  }
}

onMounted(() => schedule(3000))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.upd { margin-top: 8px; }
.upd-badge { width: 100%; display: block; }
.upd-line { font-size: 11px; color: var(--muted, #6b7280); margin-top: 4px; text-align: center; line-height: 1.3; }
</style>
