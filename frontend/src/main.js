import { ElNotification } from 'element-plus'
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import vi from 'element-plus/es/locale/lang/vi'
import './style.css'
import Root from './Root.vue'

const app = createApp(Root).use(ElementPlus, { locale: { ...vi, el: { ...vi.el, popconfirm: { confirmButtonText: 'Đồng ý', cancelButtonText: 'Hủy' }, messagebox: { ...vi.el.messagebox, confirm: 'Đồng ý' } } } })
// lời gọi API hỏng đã có câu báo trên màn hình (api.js): không in thêm lỗi trần ra console
const shown = (e) => e?.isAxiosError === true
app.config.errorHandler = (e) => { if (!shown(e)) console.error(e) }
window.addEventListener('unhandledrejection', (e) => { if (shown(e.reason)) e.preventDefault() })
app.mount('#app')

// báo server là cửa sổ app còn mở (đóng hết cửa sổ thì app tự tắt)
// báo khi server đã được cập nhật bản mới mà cửa sổ còn giữ giao diện cũ (cửa sổ mở từ trước)
let build = null
let warned = false
let running = false
const ping = () => fetch('/api/ping').then((r) => r.json()).then((d) => {
  if (!d || !d.build) return
  running = !!d.running
  if (build === null) build = d.build
  else if (d.build !== build && !warned) {
    warned = true
    ElNotification({ title: 'App vừa được cập nhật', type: 'warning', duration: 0,
      message: 'Bấm F5 để tải giao diện mới. Tác vụ đang chạy không bị ảnh hưởng.' })
  }
}).catch(() => {})
ping()
setInterval(ping, 5000)

// Đóng cửa sổ = tắt cả app (server + Claude đang chạy). Còn tác vụ đang chạy thì trình duyệt hỏi lại trước khi đóng.
window.addEventListener('beforeunload', (e) => {
  if (running) { e.preventDefault(); e.returnValue = '' }
})
window.addEventListener('pagehide', () => { navigator.sendBeacon('/api/bye') })
