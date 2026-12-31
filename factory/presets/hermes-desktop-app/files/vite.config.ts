import { svelte } from '@sveltejs/vite-plugin-svelte';
import { playwright } from '@vitest/browser-playwright';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const standIn = fileURLToPath(new URL('./src/dev/sdk.ts', import.meta.url));

export default defineConfig(({ command, mode }) => ({
	plugins: [svelte({ compilerOptions: { runes: true, css: 'injected' }, configFile: false })],
	// Only the build talks to the real SDK, which Hermes Desktop provides at runtime.
	resolve: {
		alias: command === 'build' ? [] : [{ find: '@hermes/plugin-sdk', replacement: standIn }]
	},
	define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify(mode) } : {},
	build: {
		outDir: 'desktop',
		emptyOutDir: true,
		target: 'es2023',
		// Readable output: people review a plugin before they install it.
		minify: false,
		lib: { entry: 'src/plugin.ts', formats: ['es'], fileName: () => 'plugin.js' },
		rolldownOptions: { external: ['@hermes/plugin-sdk', 'react', 'react/jsx-runtime'] }
	},
	test: {
		// Test servers listen on this computer only.
		api: { host: '127.0.0.1' },
		expect: { requireAssertions: true },
		projects: [
			{
				extends: true,
				test: {
					name: 'browser',
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({
							launchOptions: { executablePath: process.env.CHROMIUM_PATH }
						}),
						instances: [{ browser: 'chromium' }]
					},
					include: ['src/**/*.spec.ts']
				}
			},
			{ extends: true, test: { name: 'bundle', environment: 'node', include: ['tests/*.spec.ts'] } }
		]
	}
}));
