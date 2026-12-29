import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'test/e2e',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    ignoreHTTPSErrors: true,
    locale: 'pt-BR',
    viewport: { width: 1440, height: 900 },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'pnpm dev', url: 'http://localhost:3000/robots.txt', reuseExistingServer: true },
})
