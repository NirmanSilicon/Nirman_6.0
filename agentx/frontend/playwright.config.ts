import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests", workers: 1, timeout: 60_000,
  expect: { timeout: 10_000 }, reporter: "list", outputDir: "./reports/browser",
  use: {
    baseURL: "http://127.0.0.1:18084", channel: process.platform === "win32" ? "msedge" : undefined,
    headless: true, viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure", trace: "retain-on-failure",
  },
});
