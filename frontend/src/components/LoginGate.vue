<template>
  <div class="gate">
    <TetBackground />

    <section class="card narrow" :class="{ 'confetti-host': showConfetti }">
      <TetConfetti v-if="showConfetti" />

      <div class="auth-head">
        <div class="logo-lg">P</div>
        <h2>PAM Studio</h2>
        <p>Đăng nhập bằng tài khoản được cấp. Mỗi máy dùng một tài khoản.</p>
      </div>

      <div v-if="checking" class="muted center">Đang kiểm tra tài khoản…</div>

      <!-- vì sao phải đăng nhập lại (bị khóa, gỡ máy, hết hạn offline…): luôn hiện, nằm trên form -->
      <div v-if="!checking && notes.length" class="ended-note"><p v-for="n in notes" :key="n">{{ n }}</p></div>
      <!-- chỉ chữ còn nằm trong trang này, server chưa giữ được -->
      <details v-for="t in checking ? [] : texts" :key="t.id" class="unkept">
        <summary>{{ t.label }}: xem chữ chưa giữ được</summary>
        <textarea :value="t.text" rows="5" readonly @focus="$event.target.select()"></textarea>
        <button type="button" class="link" @click="copy(t)">{{ copied === t.id ? 'Đã chép' : 'Chép' }}</button>
      </details>

      <!-- đổi mật khẩu khi đăng nhập bằng mật khẩu tạm -->
      <template v-if="checking"></template>
      <template v-else-if="mustChange">
        <p class="note">Mật khẩu này là tạm thời. Đặt mật khẩu mới để vào app.</p>
        <form @submit.prevent="changePassword">
          <label>Mật khẩu mới (≥ 8 ký tự)
            <input v-model="newPass" type="password" placeholder="Mật khẩu mới" autocomplete="new-password" :disabled="busy" />
          </label>
          <label>Nhập lại mật khẩu mới
            <input v-model="newPass2" type="password" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" :disabled="busy" />
          </label>
          <p v-if="passHint" class="hint">{{ passHint }}</p>
          <button :disabled="busy || newPass.length < 8 || newPass !== newPass2">{{ busy ? 'Đang đổi…' : 'Đổi mật khẩu & vào app' }}</button>
        </form>
        <div v-if="msg" class="msg">{{ msg }}</div>
      </template>

      <template v-else>
        <form @submit.prevent="submit">
          <label>Tên đăng nhập
            <input v-model="username" placeholder="Tên đăng nhập" autocomplete="username" :disabled="busy" />
          </label>
          <label>Mật khẩu
            <input v-model="password" type="password" placeholder="Mật khẩu" autocomplete="current-password" :disabled="busy" />
          </label>
          <button :disabled="busy || !username || !password">{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
        </form>
        <div v-if="msg" class="msg">{{ msg }}</div>
        <div class="foot">
          <a v-if="server" class="link" :href="server" target="_blank" rel="noopener">Quên mật khẩu?</a>
          <button class="link" :disabled="busy" @click="check(true)">Thử lại</button>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import api, { clock } from '../api'
import TetBackground from './festive/TetBackground.vue'
import TetConfetti from './festive/TetConfetti.vue'

const props = defineProps({ status: { type: Object, default: () => ({}) }, left: { type: Number, default: -1 }, note: { type: String, default: '' }, texts: { type: Array, default: () => [] }, lastExit: { type: String, default: '' } })
const emit = defineEmits(['licensed'])
const checking = ref(true)
const busy = ref(false)
const username = ref('')
const password = ref('')
const msg = ref('')
const server = ref('')
const mustChange = ref(false)
const newPass = ref('')
const newPass2 = ref('')

// confetti chỉ bung khi đã hiện form đăng nhập (không trong lúc kiểm tra / đổi MK)
const showConfetti = computed(() => !checking.value && !mustChange.value)

// vì sao nút "Đổi mật khẩu" còn mờ
const passHint = computed(() => (busy.value ? '' : newPass.value.length < 8 ? `Mật khẩu mới cần ít nhất 8 ký tự${newPass.value ? `, còn thiếu ${8 - newPass.value.length}` : ''}.`
  : !newPass2.value ? 'Nhập lại mật khẩu mới một lần nữa.' : newPass.value !== newPass2.value ? 'Hai ô mật khẩu chưa giống nhau.' : ''))

const copied = ref('')
async function copy(t) { await navigator.clipboard.writeText(t.text); copied.value = t.id }

const checked = ref({})
const reason = computed(() => props.status.reason || checked.value.reason || '')
const notes = computed(() => [props.lastExit, reason.value !== msg.value && reason.value, countdown.value, props.note].filter(Boolean))
const countdown = computed(() => {
  if (props.left < 0) return ''
  const t = clock(props.left)
  if (props.status.phase === 'REVOKED')
    return props.status.busy ? `Việc đang chạy vẫn chạy ngầm. Sau ${t} app tự tắt; đăng nhập lại trước đó thì mọi việc chạy tiếp.`
      : `App tự tắt sau ${t} nếu chưa đăng nhập lại.`
  return props.status.phase === 'LOGGED_OUT' && props.status.busy ? `Việc đang chạy sẽ tạm dừng sau ${t}; đăng nhập lại trước đó thì chạy tiếp.` : ''
})

async function check(force) {
  checking.value = !force && checking.value
  busy.value = force
  try {
    const s = await api.get('/license/status', { params: force ? { force: 1 } : {}, quiet: true })
    server.value = s.server || ''
    if (s.allowed) return emit('licensed')
    checked.value = s
    msg.value = ''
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

onMounted(() => check(false))
</script>

<style scoped>
/* Palette Tết 2027 (đỏ–vàng/gold) mang từ App-Manager web sang — sáng theo OS. */
.gate {
  --gold: #d4af37;
  --tet-red: #c8102e;
  --card: #ffffff;
  --text: #1e2430;
  --muted: #64708a;
  --line: #e4e8f1;
  --accent: #c8102e;
  --accent-600: #a60d26;
  --accent-contrast: #ffffff;
  --accent-ring: rgba(200, 16, 46, .26);
  --field: #ffffff;
  --bad: #c0271e;
  --bg-grad-1: #fbeef0;
  --bg-grad-2: #fff7f0;
  --shadow-lg: 0 18px 44px rgba(23, 33, 61, .14), 0 6px 14px rgba(23, 33, 61, .07);

  position: fixed; inset: 0; z-index: 2000;
  display: flex; padding: 16px; overflow: auto;
  color: var(--text);
  font-family: var(--font-ui, 'Segoe UI', system-ui, sans-serif);
  background-image:
    radial-gradient(900px 440px at 85% -10%, rgba(230, 185, 79, .22), transparent 60%),
    radial-gradient(760px 420px at 8% 0%, rgba(200, 16, 46, .16), transparent 60%),
    linear-gradient(180deg, var(--bg-grad-1), var(--bg-grad-2) 70%);
}

/* Dải gold mảnh trên đỉnh màn */
.gate::before {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px; z-index: 3;
  background: linear-gradient(90deg, #e6b94f, var(--tet-red) 35%, #e6b94f 50%, var(--tet-red) 65%, #e6b94f);
  pointer-events: none;
}

.card.narrow {
  position: relative; z-index: 2;
  margin: auto; /* giữa màn; cửa sổ thấp thì cuộn được từ đầu tới cuối */
  width: 100%; max-width: 380px; flex: none;
  background: var(--card);
  border: 1px solid rgba(230, 185, 79, .55);
  border-radius: 18px;
  padding: 30px 26px 26px;
  box-shadow: var(--shadow-lg), 0 0 0 1px rgba(230, 185, 79, .3);
}
.confetti-host { overflow: hidden; }

.auth-head { text-align: center; margin-bottom: 20px; }
.logo-lg {
  width: 56px; height: 56px; margin: 0 auto 12px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 15px;
  font-size: 28px; font-weight: 800; color: #fff;
  background: linear-gradient(135deg, #e23b4e, #9c0c1f);
  box-shadow: 0 4px 14px rgba(200, 16, 46, .4), 0 0 0 2px rgba(230, 185, 79, .55);
}
.auth-head h2 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: .01em; }
.auth-head p { margin: 6px 0 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
.hint { margin: -4px 0 0; font-size: 12.5px; color: var(--muted); }
.note { color: var(--muted); font-size: 13px; margin: 0 0 14px; text-align: center; }
/* Lời nhắc "hết phiên" — nhẹ nhàng (tông gold), không phải lỗi đỏ, không gây hoảng */
.ended-note {
  margin: 0 0 16px; padding: 10px 12px; text-align: center;
  font-size: 13px; font-weight: 600; color: var(--text);
  background: rgba(230, 185, 79, .12);
  border: 1px solid rgba(230, 185, 79, .5); border-radius: 10px;
}

.unkept { margin: 0 0 12px; font-size: 13px; }
.unkept summary { cursor: pointer; font-weight: 600; }
.unkept textarea { width: 100%; margin-top: 6px; padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--field); color: var(--text); font: 13px/1.5 var(--font-mono, monospace); resize: vertical; }
.ended-note p { margin: 0; line-height: 1.45; }
.ended-note p + p { margin-top: 4px; font-weight: 400; }

form { display: flex; flex-direction: column; gap: 14px; }
label { display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--muted); }
input {
  font: inherit; font-weight: 400; color: var(--text);
  padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--field);
  transition: border-color .14s, box-shadow .14s;
}
input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-ring); }
input:disabled { opacity: .6; }

button {
  font: inherit; margin-top: 2px; padding: 11px; border: none; border-radius: 10px;
  background: var(--accent); color: var(--accent-contrast); font-weight: 700; cursor: pointer;
  transition: background .14s, transform .06s;
}
button:hover:not(:disabled) { background: var(--accent-600); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: .55; cursor: default; }

.msg { margin-top: 14px; color: var(--bad); font-size: 13px; text-align: center; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; }
.muted { color: var(--muted); font-size: 13px; }
.center { text-align: center; padding: 20px 0; }
.link {
  background: none; border: none; box-shadow: none; margin: 0; padding: 2px;
  color: var(--accent); font-size: 12.5px; font-weight: 600; width: auto; cursor: pointer;
}
.link:hover:not(:disabled) { background: none; text-decoration: underline; }
.link:disabled { opacity: .5; cursor: default; }

/* Theo OS: chế độ tối (giữ tông đỏ–vàng, nền + thẻ tối) */
@media (prefers-color-scheme: dark) {
  .gate {
    --gold: #e9c46a;
    --tet-red: #ff5a6a;
    --card: #141a28;
    --text: #e7ebf3;
    --muted: #9aa6bd;
    --line: #30405c;
    --accent: #ff5a6a;
    --accent-600: #f0465a;
    --accent-contrast: #1b0d10;
    --accent-ring: rgba(255, 90, 106, .32);
    --field: #101624;
    --bad: #f87171;
    --bg-grad-1: #190c12;
    --bg-grad-2: #0b1020;
    --shadow-lg: 0 22px 50px rgba(0, 0, 0, .6);
    background-image:
      radial-gradient(900px 440px at 85% -10%, rgba(233, 196, 106, .14), transparent 60%),
      radial-gradient(760px 420px at 8% 0%, rgba(255, 90, 106, .12), transparent 60%),
      linear-gradient(180deg, var(--bg-grad-1), var(--bg-grad-2) 70%);
  }
}
@media (max-height: 700px) { /* màn thấp: bớt phần trang trí để ô đăng nhập nằm trong tầm mắt */
  .gate { padding: 8px; }
  .card.narrow { padding: 14px 22px; }
  .auth-head { margin-bottom: 10px; }
  .auth-head .logo-lg, .auth-head p { display: none; }
  .ended-note { margin-bottom: 10px; padding: 7px 10px; }
  form { gap: 8px; }
  .foot { margin-top: 8px; }
}
</style>
