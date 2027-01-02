<template>
  <div v-if="gone" class="gone" role="alert">
    <div class="gone-box">
      <b>{{ updating ? 'Đang cập nhật' : 'App đã tắt' }}</b>
      <p>{{ updating ? 'App tự mở lại sau khoảng 1–3 phút.' : 'Mở lại PAM Studio để làm tiếp.' }}</p>
      <p v-if="notKept">Chữ vừa gõ có thể chưa kịp giữ lại. Để nguyên trang này, mở lại PAM Studio thì app tự giữ tiếp.</p>
    </div>
  </div>
  <LoginGate v-if="!licensed" :status="lic" :left="left" :note="unsavedNote" :texts="unkept" :last-exit="lastExit" @licensed="entered" />
  <div v-else class="frame">
    <div ref="bars" class="bars">
      <div v-if="lic.phase === 'NET_LOST'" class="bar net-lost" role="alert">
        <span v-if="left > 0">Mất mạng. App tự tắt sau <b>{{ clock(left) }}</b> nếu chưa có mạng lại{{ lic.busy ? '; việc đang chạy sẽ tạm dừng, lần sau bấm Chạy tiếp' : '' }}. {{ unsavedNote }}</span>
        <span v-else>Mất mạng quá lâu, app đang tắt… {{ unsavedNote }}</span>
      </div>
      <div v-if="lastExit" class="bar last-exit" role="status">
        <span>{{ lastExit }}</span><button type="button" @click="closeLastExit">Đã rõ</button>
      </div>
    </div>
    <App class="app" :user="lic.displayName || lic.username || ''" @logout="logout" />
  </div>
</template>

<script setup>
// Cổng đăng nhập App Manager (31/12/2026): App chính chỉ hiện khi tài khoản còn quyền dùng PAM. Backend tự kiểm quyền, tự đếm giờ và tự tắt app
// (AccessGuard, LicenseService); ở đây chỉ hỏi trạng thái đã có để hiện đúng màn và đồng hồ.
// Mất quyền giữa chừng chỉ là đổi màn hình trong trang nên không kích hoạt beforeunload / bye → việc đang chờ vẫn chạy ngầm.
import { ElMessageBox } from 'element-plus'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import App from './App.vue'
import LoginGate from './components/LoginGate.vue'
import api, { clock, updating } from './api'
import { arrival, flushDrafts, notKept, unkept, unsavedNote } from './drafts'

const licensed = ref(false)
const lic = ref({})
const left = ref(-1)   // ms còn lại, tự trừ mỗi giây giữa hai lần hỏi
const gone = ref(false) // server của app không còn (app đã tắt) mà trang này còn mở
const bars = ref(null)
let silent = 0
let timers = []

// lời báo "lần trước tự tắt vì…": hiện tới khi bấm Đã rõ, tải lại trang không hiện nữa
const seen = ref(sessionStorage.getItem('pam.lastExit') || '')
const lastExit = computed(() => (lic.value.lastExit && lic.value.lastExit !== seen.value ? lic.value.lastExit : ''))
function closeLastExit() { seen.value = lic.value.lastExit; sessionStorage.setItem('pam.lastExit', seen.value) }

async function poll() {
  try {
    const s = await api.get('/license/status', { quiet: true })
    silent = 0
    gone.value = false
    lic.value = s
    left.value = s.leftMs
    licensed.value = s.allowed
  } catch (e) {
    if (e.code !== 'ERR_NETWORK') return // app bận: lần sau hỏi lại
    if (++silent >= 2) gone.value = true
    else setTimeout(poll, 1000)
  }
}

watch(licensed, (on) => {
  if (on) return
  arrival.fresh = true
  ElMessageBox.close() // hộp hỏi đang mở không được nằm đè lên màn khóa
})
function entered() { licensed.value = true; poll() }

async function logout() {
  const min = Math.round((lic.value.graceMs || 0) / 60000)
  await Promise.race([Promise.all([flushDrafts(), poll()]), new Promise((r) => setTimeout(r, 3000))]) // nháp đã giữ xong, biết đúng có việc đang chạy không
  if (!licensed.value) return // vừa bị khóa trong lúc chờ
  try {
    await ElMessageBox.confirm([lic.value.busy ? `Việc đang chạy sẽ chạy ngầm thêm tối đa ${min} phút rồi tạm dừng.` : 'Lần sau cần đăng nhập lại để dùng app.', unsavedNote.value].join(' '),
      'Đăng xuất?', { confirmButtonText: 'Đăng xuất', cancelButtonText: 'Hủy', type: 'warning' })
  } catch { return }
  await api.post('/license/logout')
  await poll()
}

function locked() { licensed.value = false; poll() }
function check() { if (!silent) poll() }

// hộp thoại mở ra thì nằm dưới các băng báo, không che nhau
const barHeight = new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', (bars.value?.offsetHeight || 0) + 'px'))
watch(bars, (el) => { barHeight.disconnect(); if (el) barHeight.observe(el); else document.documentElement.style.setProperty('--bar-h', '0px') })

onMounted(() => {
  poll()
  window.addEventListener('need-license', locked)
  window.addEventListener('app-silent', check)
  timers = [setInterval(poll, 5000), setInterval(() => { if (left.value > 0) left.value = Math.max(0, left.value - 1000) }, 1000)]
})
onBeforeUnmount(() => {
  timers.forEach(clearInterval)
  barHeight.disconnect()
  window.removeEventListener('need-license', locked)
  window.removeEventListener('app-silent', check)
})
</script>

<style scoped>
.frame { height: 100vh; display: flex; flex-direction: column; }
.app { flex: 1; min-height: 0; height: auto; }
/* trên cả hộp thoại đang mở (style.css đẩy hộp thoại xuống --bar-h) */
.bars { position: relative; z-index: 9999; }
/* nằm trong dòng chảy của trang nên không bao giờ che nút */
.bar { padding: 8px 16px; font-size: 14px; line-height: 1.5; color: #fff; display: flex; align-items: center; justify-content: center; gap: 12px; }
.net-lost { background: #7f1d1d; }
.last-exit { background: #1e3a8a; }
.last-exit button { flex: none; border: 1px solid #fff; background: transparent; color: #fff; border-radius: 6px; padding: 3px 12px; font: inherit; cursor: pointer; }
.gone { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgb(15 23 42 / 72%); }
.gone-box { background: #fff; color: #1e2430; border-radius: 14px; padding: 24px 28px; max-width: 420px; text-align: center; font-size: 15px; }
.gone-box b { font-size: 19px; }
.gone-box p { margin: 8px 0 0; line-height: 1.5; }
</style>
