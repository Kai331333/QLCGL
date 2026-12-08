import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // GitHub Pages project site: https://<user>.github.io/QLCGL/
  base: process.env.GITHUB_PAGES === 'true' ? '/QLCGL/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
      'lucide-react': path.resolve(rootDir, './src/icons/lucide.tsx'),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
})
