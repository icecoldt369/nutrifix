import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
// For NutriFix embed: TRACKER_BASE=/tracker/ vite build (served under /tracker by server/index.ts)
export default defineConfig({
  plugins: [react()],
  base: process.env.TRACKER_BASE?.trim() || '/',
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  /** Expose MOONSHOT_* / KIMI_* from .env to the client (same exposure as any browser-stored key). */
  envPrefix: ['VITE_', 'MOONSHOT_', 'KIMI_'],
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
    },
  },
})
