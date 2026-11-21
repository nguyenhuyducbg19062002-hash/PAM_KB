import { ElNotification } from 'element-plus'
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './style.css'
import App from './App.vue'

createApp(App).use(ElementPlus).mount('#app')

// báo server là cửa sổ app còn mở (đóng hết cửa sổ thì app tự tắt)
// báo khi server đã được cập nhật bản mới mà cửa sổ còn giữ giao diện cũ (cửa sổ mở từ trước)
let build = null
let warned = false
const ping = () => fetch('/api/ping').then((r) => r.json()).then((d) => {
  if (!d || !d.build) return
  if (build === null) build = d.build
  else if (d.build !== build && !warned) {
    warned = true
    ElNotification({ title: 'App vừa được cập nhật', type: 'warning', duration: 0,
      message: 'Bấm F5 để tải giao diện mới. Tác vụ đang chạy không bị ảnh hưởng.' })
  }
}).catch(() => {})
ping()
setInterval(ping, 5000)
