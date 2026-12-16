import { defineConfig, devices } from "playwright/test";

/**
 * E2E 設定。`npx playwright test` で実行する。
 * ブラウザが未導入の環境では CI 側で `npx playwright install --with-deps chromium` を実行する。
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: {
    command: "npm run preview -- --port 4173 --host 127.0.0.1",
    url: "http://127.0.0.1:4173/rust-duel/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
