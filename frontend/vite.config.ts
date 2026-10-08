import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    // 5173 (Vite's default) falls inside a Windows/Hyper-V excluded port range on some machines.
    port: Number(process.env.PORT ?? 5500),
    strictPort: true,
    proxy: {
      '/api': {
        // API_TARGET points the console at another backend, e.g. a scratch one for a demo.
        target: process.env.API_TARGET ?? 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    // The Portuguese phrase table is fetched on demand in the browser; tests have it from the start.
    setupFiles: ['src/i18n/test-setup.ts'],
  },
})
