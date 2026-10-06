import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Every element is created through src/i18n, which puts its text in the chosen language.
  // The JSX factory itself is set by `jsxImportSource` in tsconfig.app.json.
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@i18n': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  // It is source, not a package: pre-bundling it would give the factory its own copy of the
  // language state, separate from the one the switcher changes.
  optimizeDeps: { exclude: ['@i18n/jsx-runtime', '@i18n/jsx-dev-runtime'] },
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
})
