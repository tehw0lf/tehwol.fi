import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// For CI, you may want to set BASE_URL to the deployed application.
// Must match the serve target's port in project.json. Each workspace has its
// own, so a dev server another repo left running is never reused by mistake.
const port = 4215;
const baseURL = process.env['BASE_URL'] || `http://localhost:${port}`;
// The desktop toolbar appears from 1352px, wider than the 1280px of the desktop
// device presets, so the projects widen their viewport to keep testing it.
const viewport = { width: 1366, height: 720 };

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// require('dotenv').config();

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry'
  },
  /* Run your local dev server before starting the tests. Without HMR: with it,
     Firefox was seen logging the dev server's component update modules
     (/@ng/component) as failed dynamic imports during a test, which the
     console error fixture reports. The trigger of those updates is not
     established; the e2e run does not need HMR. */
  webServer: {
    command: 'npx nx serve tehwolfde --hmr=false',
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    cwd: workspaceRoot
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport }
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport }
    },

    // Only run WebKit in CI - has symbol conflicts on Arch Linux locally
    ...(process.env.CI
      ? [
          {
            name: 'webkit',
            use: { ...devices['Desktop Safari'], viewport }
          }
        ]
      : [])

    // Uncomment for mobile browsers support
    /* {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    }, */

    // Uncomment for branded browsers
    /* {
      name: 'Microsoft Edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    {
      name: 'Google Chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    } */
  ]
});
