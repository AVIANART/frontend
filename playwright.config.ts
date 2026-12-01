import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// RHEL/el9 hosts often lack distro packages Playwright's Chromium needs.
// If a user-local sysroot was extracted under ~/.cache/ms-playwright/sysroot, use it.
const playwrightSysrootLib = path.join(os.homedir(), '.cache/ms-playwright/sysroot/usr/lib64');
if(fs.existsSync(playwrightSysrootLib)) {
    const previous = process.env.LD_LIBRARY_PATH ?? '';
    process.env.LD_LIBRARY_PATH = previous
        ? `${playwrightSysrootLib}:${previous}`
        : playwrightSysrootLib;
}

/**
 * E2E against `npm run dev`. Specs intercept `/v1/**`
 * so no seed POST hits the live API.
 */
export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'list',
    use: {
        baseURL: 'http://127.0.0.1:5173',
        trace: 'on-first-retry',
        ...devices['Desktop Chrome'],
    },
    webServer: {
        command: 'npm run dev -- --host 127.0.0.1 --port 5173',
        url: 'http://127.0.0.1:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
