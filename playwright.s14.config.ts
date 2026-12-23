import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "science-studio.spec.ts",
  workers: 1,
  retries: 0,
  outputDir: "./tmp/s14/browser",
  timeout: 150_000,
  expect: { timeout: 15000 },
  use: {
    actionTimeout: 20_000,
    baseURL: "http://127.0.0.1:5294",
    serviceWorkers: "block",
    launchOptions: {
      args: ["--enable-unsafe-swiftshader"],
      executablePath: process.env.CHROME_PATH,
    },
    viewport: { width: 1440, height: 900 },
    trace: "off",
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5294 --strictPort",
    url: "http://127.0.0.1:5294",
    timeout: 120000,
  },
});
