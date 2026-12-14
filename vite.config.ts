import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 3847, strictPort: true },
  preview: { port: 3847, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
})
