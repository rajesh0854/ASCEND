import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false, ws: true },
    },
  },
  // `vite preview` is how scripts/ascend.sh serves the built app on the network.
  // ASCEND_API: backend origin to proxy to; ASCEND_CERT / ASCEND_KEY: TLS files (HTTPS is needed for mic and camera).
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.ASCEND_WEB_PORT ?? 8003),
    strictPort: true,
    https: process.env.ASCEND_CERT
      ? { cert: readFileSync(process.env.ASCEND_CERT), key: readFileSync(process.env.ASCEND_KEY ?? '') }
      : undefined,
    proxy: {
      '/api': { target: process.env.ASCEND_API ?? 'http://127.0.0.1:8002', changeOrigin: false, ws: true, secure: false },
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
  },
})
