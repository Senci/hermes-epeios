import { defineConfig, devices } from '@playwright/test';

// Uses an installed browser instead of Playwright's download, for example on NixOS.
const launchOptions = { executablePath: process.env.CHROMIUM_PATH };
const port = Number(process.env.E2E_PORT ?? 4173);
// Tests name pages relative to this, `./docs` instead of `/docs`, so they also work below a base path.
const baseURL = `http://localhost:${port}${process.env.BASE_PATH ?? ''}/`;

// Test servers listen on 127.0.0.1 only, so other computers cannot reach them.
// Tests run against the production build: run `bun run build` first (`bun run verify` does).
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	@@e2e.options@@
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 1 : 0,
	use: { baseURL, trace: 'retain-on-failure', launchOptions },
	projects: [
		{ name: 'desktop', use: devices['Desktop Chrome'] },
		{ name: 'mobile', use: devices['Pixel 7'] }
	],
	webServer: [
		@@e2e.servers@@
		{
			command: `bun run preview --host 127.0.0.1 --port ${port} --strictPort`,
			env: {
				@@e2e.env@@
			},
			port
		}
	]
});
