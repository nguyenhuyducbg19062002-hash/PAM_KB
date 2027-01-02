import axios from 'axios'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const http = axios.create({ baseURL: '/api', timeout: 60000 })
http.interceptors.response.use(
  (r) => r.data,
  (e) => {
    // bị khóa / gỡ máy / bỏ quyền giữa chừng → quay về màn đăng nhập (Root nghe sự kiện này)
    if (e.response?.status === 403 && e.response?.data?.code === 'NEED_LICENSE') {
      window.dispatchEvent(new Event('need-license'))
      return Promise.reject(e)
    }
    if (!e.response && e.code === 'ERR_NETWORK') { // server của app không trả lời: Root kiểm ngay app đã tắt chưa, không hiện "Network Error"
      window.dispatchEvent(new Event('app-silent'))
      return Promise.reject(e)
    }
    const msg = e.response?.data?.error || (e.code === 'ECONNABORTED' ? 'Chờ lâu quá chưa xong. Thử lại sau ít phút.' : e.message)
    if (!e.config?.quiet) ElMessage.error(msg) // quiet: lượt gọi tự báo lỗi theo cách riêng (vd. UpdateBanner)
    return Promise.reject(e)
  },
)
export default http

/** gửi lúc trang đang đóng (axios không kịp); trình duyệt chỉ giữ hộ lời gọi nhỏ */
export function putOnLeave(path, data) {
  const body = JSON.stringify(data)
  fetch('/api' + path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20000 }).catch(() => {})
}

/** app đang tự cài bản mới (UpdateBanner đặt): lúc app tắt thì đó là chuyện đã biết */
export const updating = ref(false)

export const money = (v) => '$' + (v || 0).toFixed(v >= 10 ? 2 : 3)
/** 272000 → "4:32" */
export const clock = (ms) => { const s = Math.max(0, Math.ceil((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
