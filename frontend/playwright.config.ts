import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  outputDir: '../test-results/browser',
  globalSetup: './tests/global-setup.ts',
  use: { baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:5093', channel: process.env.TEST_BROWSER_CHANNEL, headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
})
