import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const BACKEND = process.env.PAM_BACKEND || 'http://127.0.0.1:8097'

// Backend chỉ nhận lệnh từ chính nó (WebConfig.fromThisApp): trang của dev server này gọi thì đổi Origin thành gốc của backend, trang khác thì giữ nguyên để bị từ chối
function asTheApp(proxy) {
  proxy.on('proxyReq', (out, req) => {
    if (req.headers.origin && req.headers.origin === `http://${req.headers.host}`) out.setHeader('origin', BACKEND)
  })
}

export default defineConfig({
  plugins: [vue()],
  server: { port: 5175, proxy: { '/api': { target: BACKEND, changeOrigin: true, configure: asTheApp } } },
  build: { outDir: '../backend/src/main/resources/static', emptyOutDir: true },
})
