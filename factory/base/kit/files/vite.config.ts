import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-{{adapter}}';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
@@vite.imports@@
import { defineConfig } from 'vitest/config';
@@vite.setup-imports@@

@@vite.setup@@

export default defineConfig({
	@@vite.options@@
	plugins: [
		tailwindcss(),
		@@vite.plugins@@
		sveltekit({
			@@kit.adapter@@
			@@kit.options@@
			compilerOptions: {
				@@kit.compiler@@
				runes: ({ filename }) => (filename.includes('node_modules') ? undefined : true)
			},
			csp: {
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					// Svelte transitions and chart libraries set inline style attributes.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					@@csp@@
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: [{{pathStrategy}}],
			@@paraglide.options@@
			emitTsDeclarations: true
		})
	],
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
					include: ['src/**/*.svelte.spec.ts']
				}
			},
			{
				extends: true,
				test: {
					name: 'node',
					environment: 'node',
					include: ['src/**/*.spec.ts'],
					exclude: ['src/**/*.svelte.spec.ts']
				}
			}
		]
	}
});
