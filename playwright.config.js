import { defineConfig, devices } from '@playwright/test';

import { appUrl, browserChannel } from './spec/helpers/ui/setup/config';

// UI tests run against an already running app and service; see
// spec/ui/README.md. There is no webServer: the suite never starts them.
export default defineConfig({
    testDir: './spec/ui',
    globalSetup: './spec/helpers/ui/setup/global-setup.js',
    // One at a time by default: the Vite dev server serves each page as hundreds of unbundled
    // modules. Before each commit, also run --workers=4 --repeat-each=3
    workers: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: appUrl,
        // Without one, a click on a missing element waits out the whole test
        // timeout and reports only that
        actionTimeout: 10_000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: browserChannel } },
    ],
});
