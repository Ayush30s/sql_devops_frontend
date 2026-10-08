import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env")) process.loadEnvFile(".env");

const baseURL = process.env.APP_URL ?? "http://localhost:3000";
const backend = process.env.BACKEND_URL ?? "http://localhost:4000";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // The API is its own repository, so it has to be running already: checked first, and when it
  // isn't up the "command" just says so, instead of the suite failing page by page.
  webServer: [
    {
      command: `node -e "console.error('No backend at ${backend}: start it first (npm run dev in the backend repo).'); process.exit(1)"`,
      url: `${backend}/health`,
      reuseExistingServer: true,
      timeout: 10_000,
    },
    {
      command: "npm run dev",
      url: baseURL,
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
});
