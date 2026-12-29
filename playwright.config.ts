import { defineConfig, devices } from "@playwright/test"

// E2E 跑在 nuxt generate 的輸出上，用 wrangler dev 模擬 Cloudflare（research R10）
const PORT = 8787

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "zh-TW",
    trace: "on-first-retry",
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://localhost:${PORT}`,
          localStorage: [{ name: "hannahtw:consent", value: "denied" }],
        },
      ],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 667 }, hasTouch: true },
    },
  ],
  webServer: {
    command:
      "E2E_FIXTURES=1 LAST_UPDATED_FIXTURE=tests/fixtures/last-updated.json NUXT_PUBLIC_POSTHOG_KEY=phc_e2e NUXT_PUBLIC_POSTHOG_HOST=https://e2e-posthog.invalid pnpm generate && pnpm preview:cf",
    url: `http://localhost:${PORT}`,
    // 每次都重新建置，避免測到沒有套用測試日期的舊版本
    reuseExistingServer: false,
    timeout: 300_000,
  },
})
