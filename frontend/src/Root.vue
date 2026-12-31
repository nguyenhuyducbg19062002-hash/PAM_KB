<template>
  <LoginGate v-if="!licensed" @licensed="onLicensed" />
  <App v-else />
</template>

<script setup>
// Cổng đăng nhập App Manager (31/12/2026): App chính chỉ hiện khi tài khoản còn quyền dùng PAM. Kiểm lúc mở, định kỳ,
// và khi một lượt gọi /api trả về NEED_LICENSE (admin khóa / gỡ máy / bỏ quyền giữa chừng) thì quay lại màn đăng nhập.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import App from './App.vue'
import LoginGate from './components/LoginGate.vue'
import api from './api'

const licensed = ref(false)
let timer = null

function onLicensed() { licensed.value = true }

async function recheck() {
  try {
    const s = await api.get('/license/status', { params: { force: 1 }, quiet: true })
    if (!s.allowed) licensed.value = false
  } catch { /* mất mạng: giữ nguyên, lớp Java đã cho dùng tạm bằng giấy phép */ }
}

onMounted(() => {
  window.addEventListener('need-license', () => (licensed.value = false))
  timer = setInterval(recheck, 5 * 60000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>
