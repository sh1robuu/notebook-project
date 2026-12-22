import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "parity-release.spec.ts",
  workers: 1,
  retries: 0,
  outputDir: "./tmp/s13/integrated",
  timeout: 150_000,
  expect: { timeout: 15000 },
  use: {
    actionTimeout: 20_000,
    baseURL: "http://127.0.0.1:5277",
    serviceWorkers: "block",
    launchOptions: { executablePath: process.env.CHROME_PATH },
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node --env-file=tmp/s09-local.env tests/e2e/browser-server.ts",
      url: "http://127.0.0.1:8797/api/classroom/ready",
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command:
        "node node_modules/vite/bin/vite.js --config tests/e2e/browser-vite.config.ts --strictPort",
      url: "http://127.0.0.1:5277",
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
