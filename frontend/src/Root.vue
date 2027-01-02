<template>
  <LoginGate v-if="!licensed" :status="lic" :left="left" @licensed="licensed = true" />
  <App v-else :user="lic.displayName || lic.username || ''" @logout="logout" />
  <div v-if="licensed && lic.phase === 'NET_LOST'" class="net-lost" role="alert">
    Mất mạng. App tự tắt sau <b>{{ clock(left) }}</b> nếu chưa có mạng lại; việc đang chạy sẽ tạm dừng, lần sau bấm Tiếp tục.
  </div>
</template>

<script setup>
// Cổng đăng nhập App Manager (31/12/2026): App chính chỉ hiện khi tài khoản còn quyền dùng PAM. Backend tự kiểm quyền, tự đếm giờ và tự tắt app
// (AccessGuard, LicenseService); ở đây chỉ hỏi trạng thái đã có để hiện đúng màn và đồng hồ.
// Mất quyền giữa chừng chỉ là đổi màn hình trong trang nên không kích hoạt beforeunload / bye → việc đang chờ vẫn chạy ngầm.
import { ElMessageBox } from 'element-plus'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import App from './App.vue'
import LoginGate from './components/LoginGate.vue'
import api, { clock } from './api'

const licensed = ref(false)
const lic = ref({})
const left = ref(-1)   // ms còn lại, tự trừ mỗi giây giữa hai lần hỏi
let timers = []

async function poll() {
  try {
    const s = await api.get('/license/status', { quiet: true })
    lic.value = s
    left.value = s.leftMs
    licensed.value = s.allowed
  } catch { /* app đang tắt hoặc bận: lần sau hỏi lại */ }
}

async function logout() {
  const min = Math.round((lic.value.graceMs || 0) / 60000)
  try {
    await ElMessageBox.confirm(lic.value.busy ? `Việc đang chạy sẽ chạy ngầm thêm tối đa ${min} phút rồi tạm dừng.` : 'Lần sau cần đăng nhập lại để dùng app.',
      'Đăng xuất?', { confirmButtonText: 'Đăng xuất', cancelButtonText: 'Hủy', type: 'warning' })
  } catch { return }
  await api.post('/license/logout')
  await poll()
}

function locked() { licensed.value = false; poll() }

onMounted(() => {
  window.addEventListener('need-license', locked)
  timers = [setInterval(poll, 5000), setInterval(() => { if (left.value > 0) left.value = Math.max(0, left.value - 1000) }, 1000)]
})
onBeforeUnmount(() => {
  timers.forEach(clearInterval)
  window.removeEventListener('need-license', locked)
})
</script>

<style scoped>
.net-lost {
  position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 9999; max-width: 90vw;
  padding: 12px 20px; border-radius: 10px; background: #7f1d1d; color: #fff; font-size: 14px; box-shadow: 0 8px 24px rgb(0 0 0 / 30%);
}
</style>
