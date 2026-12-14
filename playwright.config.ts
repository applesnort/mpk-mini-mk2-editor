import { defineConfig } from '@playwright/test'

const url = 'http://localhost:3852'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: url },
  webServer: { command: 'pnpm vite --port 3852', url, reuseExistingServer: false },
})
