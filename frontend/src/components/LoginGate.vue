<template>
  <div class="gate">
    <div class="box">
      <div class="brand">PAM Studio</div>
      <p class="sub">Đăng nhập bằng tài khoản được cấp. Mỗi máy dùng một tài khoản.</p>

      <div v-if="checking" class="muted center">Đang kiểm tra tài khoản…</div>

      <!-- đổi mật khẩu khi đăng nhập bằng mật khẩu tạm -->
      <template v-else-if="mustChange">
        <p class="sub">Mật khẩu này là tạm thời. Đặt mật khẩu mới để vào app.</p>
        <form @submit.prevent="changePassword">
          <input v-model="newPass" type="password" placeholder="Mật khẩu mới (≥ 8 ký tự)" autocomplete="new-password" :disabled="busy" />
          <input v-model="newPass2" type="password" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" :disabled="busy" />
          <button :disabled="busy || newPass.length < 8 || newPass !== newPass2">{{ busy ? 'Đang đổi…' : 'Đổi mật khẩu & vào app' }}</button>
        </form>
        <div v-if="msg" class="msg">{{ msg }}</div>
      </template>

      <template v-else>
        <form @submit.prevent="submit">
          <input v-model="username" placeholder="Tên đăng nhập" autocomplete="username" :disabled="busy" />
          <input v-model="password" type="password" placeholder="Mật khẩu" autocomplete="current-password" :disabled="busy" />
          <button :disabled="busy || !username || !password">{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
        </form>
        <div v-if="msg" class="msg">{{ msg }}</div>
        <div class="foot">
          <a v-if="server" class="link" :href="server" target="_blank" rel="noopener">Quên mật khẩu?</a>
          <button class="link" :disabled="busy" @click="check(true)">Thử lại</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import api from '../api'

const emit = defineEmits(['licensed'])
const checking = ref(true)
const busy = ref(false)
const username = ref('')
const password = ref('')
const msg = ref('')
const offlineNote = ref('')
const server = ref('')
const mustChange = ref(false)
const newPass = ref('')
const newPass2 = ref('')

async function check(force) {
  checking.value = !force && checking.value
  busy.value = force
  try {
    const s = await api.get('/license/status', { params: force ? { force: 1 } : {}, quiet: true })
    server.value = s.server || ''
    if (s.allowed) return emit('licensed')
    if (s.message && s.state !== 'NEED_LOGIN') msg.value = s.message
  } catch {
    msg.value = 'Không kết nối được máy chủ đăng nhập. Kiểm tra mạng rồi bấm Thử lại.'
  } finally {
    checking.value = false
    busy.value = false
  }
}

async function submit() {
  busy.value = true
  msg.value = ''
  try {
    const s = await api.post('/license/login', { username: username.value.trim(), password: password.value }, { quiet: true })
    server.value = s.server || server.value
    if (s.allowed) { password.value = ''; return emit('licensed') }
    if (s.mustChange) { mustChange.value = true; msg.value = ''; return }   // giữ password hiện tại làm mật khẩu tạm để đổi
    msg.value = s.error || s.message || 'Đăng nhập không thành công.'
  } catch (e) {
    msg.value = e?.response?.data?.error || 'Không kết nối được máy chủ đăng nhập.'
  } finally {
    busy.value = false
  }
}

async function changePassword() {
  if (newPass.value !== newPass2.value) { msg.value = 'Hai mật khẩu chưa khớp.'; return }
  busy.value = true
  msg.value = ''
  try {
    const s = await api.post('/license/change-password', { username: username.value.trim(), current: password.value, next: newPass.value }, { quiet: true })
    if (s.allowed) { password.value = ''; newPass.value = ''; newPass2.value = ''; return emit('licensed') }
    msg.value = s.error || 'Đổi mật khẩu không thành công.'
  } catch (e) {
    msg.value = e?.response?.data?.error || 'Không kết nối được máy chủ.'
  } finally {
    busy.value = false
  }
}

onMounted(check)
</script>

<style scoped>
.gate { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: #0f1115; padding: 16px; }
.box { width: 100%; max-width: 360px; background: #1a1f25; border: 1px solid #2a313a; border-radius: 12px; padding: 28px 24px; color: #e5e7eb; }
.brand { font-size: 22px; font-weight: 800; }
.sub { color: #9aa3ae; margin: 6px 0 20px; font-size: 13px; }
form { display: flex; flex-direction: column; gap: 10px; }
input { font: inherit; padding: 10px 12px; border: 1px solid #2a313a; border-radius: 8px; background: #11151a; color: #e5e7eb; }
button { font: inherit; padding: 10px; border: none; border-radius: 8px; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
.msg { margin-top: 12px; color: #f87171; font-size: 13px; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
.muted { color: #9aa3ae; font-size: 12px; }
.center { text-align: center; padding: 20px 0; }
.link { background: none; color: #60a5fa; padding: 0; font-size: 12px; width: auto; }
</style>
