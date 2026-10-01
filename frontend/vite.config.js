import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Same-origin dev setup: the browser talks only to Vite (localhost:5173), which
// forwards Laravel paths to Caddy. Sanctum cookies then behave as in production.
const backend = process.env.VITE_PROXY_TARGET ?? 'http://web:80'
const laravelPaths = ['/api', '/sanctum', '/storage', '/up']

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: Object.fromEntries(laravelPaths.map((path) => [path, backend])),
  },
})
