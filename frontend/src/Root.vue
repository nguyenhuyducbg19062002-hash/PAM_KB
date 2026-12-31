<template>
  <LoginGate v-if="!licensed" :ended="sessionEnded" @licensed="onLicensed" />
  <App v-else />
</template>

<script setup>
// Cổng đăng nhập App Manager (31/12/2026): App chính chỉ hiện khi tài khoản còn quyền dùng PAM. Kiểm lúc mở, định kỳ,
// và khi một lượt gọi /api trả về NEED_LICENSE (admin khóa / gỡ máy / bỏ quyền giữa chừng) thì quay lại màn đăng nhập.
// Mất quyền GIỮA CHỪNG chỉ quay về màn đăng nhập — KHÔNG tắt app, KHÔNG dừng tác vụ nền đang chạy (nó chạy nốt, lưu kết quả
// ở backend, xem lại sau khi đăng nhập lại). Đây chỉ là đổi màn hình trong trang nên không kích hoạt beforeunload/bye → app vẫn sống.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import App from './App.vue'
import LoginGate from './components/LoginGate.vue'
import api from './api'

const licensed = ref(false)
const sessionEnded = ref(false)   // true khi bị mất quyền giữa chừng → hiện lời nhắc nhẹ nhàng ở màn đăng nhập
let timer = null

function onLicensed() { licensed.value = true; sessionEnded.value = false }

// Hết quyền giữa chừng: về màn đăng nhập (chỉ đánh dấu "kết thúc phiên" khi đang ở trong app, không phải lần mở app đầu).
function endSession() {
  if (licensed.value) sessionEnded.value = true
  licensed.value = false
}

async function recheck() {
  try {
    const s = await api.get('/license/status', { params: { force: 1 }, quiet: true })
    if (!s.allowed) endSession()
  } catch { /* mất mạng: giữ nguyên, lớp Java đã cho dùng tạm bằng giấy phép */ }
}

onMounted(() => {
  window.addEventListener('need-license', endSession)
  timer = setInterval(recheck, 5 * 60000)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  window.removeEventListener('need-license', endSession)
})
</script>
