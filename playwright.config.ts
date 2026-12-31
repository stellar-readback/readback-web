import { defineConfig, devices } from "@playwright/test";

const port = 3107;
// Set READBACK_CHROMIUM to use a Chromium that is already on the computer. Without it, Playwright uses its own.
const executablePath = process.env.READBACK_CHROMIUM;

const chromiumLaunch = executablePath ? { launchOptions: { executablePath } } : {};

export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...chromiumLaunch } },
    { name: "narrow", testMatch: /access\.spec\.ts/, use: { ...devices["Desktop Chrome"], ...chromiumLaunch, viewport: { width: 320, height: 640 } } },
    { name: "dark", testMatch: /access\.spec\.ts/, use: { ...devices["Desktop Chrome"], ...chromiumLaunch, colorScheme: "dark" } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
