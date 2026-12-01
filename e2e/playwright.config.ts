import { defineConfig, devices } from '@playwright/test'

const port = 5190

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  // Firefox is slow to start under load; editors are not.
  timeout: 60_000,
  workers: process.env.CI ? 2 : '50%',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grepInvert: /@mobile/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grepInvert: /@mobile/ },
    // Touch devices: only the tests tagged @mobile.
    { name: 'android', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
    { name: 'iphone', use: { ...devices['iPhone 14'] }, grep: /@mobile/ },
  ],
  webServer: [
    { command: `vite --port ${port} --strictPort`, port, reuseExistingServer: !process.env.CI },
    // The framework examples (frameworks.spec.ts). Angular reads the built packages.
    {
      command: 'pnpm --filter example-svelte dev',
      port: 5184,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm --filter example-angular dev',
      port: 5185,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
