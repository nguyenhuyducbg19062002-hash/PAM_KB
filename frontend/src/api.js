import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({ baseURL: '/api', timeout: 60000 })
http.interceptors.response.use(
  (r) => r.data,
  (e) => {
    const msg = e.response?.data?.error || e.message
    ElMessage.error(msg)
    return Promise.reject(e)
  },
)
export default http

export const money = (v) => '$' + (v || 0).toFixed(v >= 10 ? 2 : 3)
