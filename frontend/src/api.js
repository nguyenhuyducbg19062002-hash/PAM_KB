import axios from 'axios'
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
    const msg = e.response?.data?.error || e.message
    if (!e.config?.quiet) ElMessage.error(msg) // quiet: lượt gọi tự báo lỗi theo cách riêng (vd. UpdateBanner)
    return Promise.reject(e)
  },
)
export default http

export const money = (v) => '$' + (v || 0).toFixed(v >= 10 ? 2 : 3)
/** 272000 → "4:32" */
export const clock = (ms) => { const s = Math.max(0, Math.ceil((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
