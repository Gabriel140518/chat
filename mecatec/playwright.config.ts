import { defineConfig, devices } from '@playwright/test'

const PORTA = 4179
const iphone = devices['iPhone 15']

/**
 * Os testes rodam sobre a versão de produção (npm run build), a mesma que vai para o iPhone.
 * "iphone-safari" usa o WebKit, motor do Safari; "iphone-chromium" repete tudo em outro motor.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 3 : 4,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...iphone,
    baseURL: `http://localhost:${PORTA}/`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 8_000,
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'iphone-safari', use: { browserName: 'webkit' } },
    { name: 'iphone-chromium', use: { browserName: 'chromium' } },
  ],
  webServer: { command: 'node tests/e2e/servidor.mjs', url: `http://localhost:${PORTA}/t-pronto/`, reuseExistingServer: !process.env.CI },
})
