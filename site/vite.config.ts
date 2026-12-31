import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vitest/config';
import inlang from './project.inlang/settings.json' with { type: 'json' };

// `BASE_PATH=/some/path bun run build` makes the app work at https://example.org/some/path/.
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;
// Paraglide looks for the locale at the start of the path unless it is told otherwise. The base locale
// has no prefix and matches everything, so it comes last.
const pattern = (prefix = '') => `${base}${prefix}/:path(.*)?`;
const others = inlang.locales.filter((locale) => locale !== inlang.baseLocale);
const localized = [
	...others.map((locale) => [locale, pattern(`/${locale}`)]),
	[inlang.baseLocale, pattern()]
] as [string, string][];

export default defineConfig({
	define: { 'import.meta.env.BASE_PATH': JSON.stringify(base) },
	plugins: [
		tailwindcss(),
		// Compiles Markdown to Svelte, so docs/ of this repository is code here.
		mdsvex({
			extensions: ['.md'],
			heading_ids: true,
			components: '#lib/content/elements.ts',
			links: { base: { import: 'contentHref', from: '#generated/lib/content/href.js' } }
		}),
		sveltekit({
			adapter: adapter({ fallback: '404.html' }),
			// Canonical links and the sitemap need the public origin. Unset, SvelteKit takes it from the request,
			// and prerendered pages say http://sveltekit-prerender: set it for every published build.
			paths: { base, origin: process.env.SITE_URL || undefined },
			extensions: ['.svelte', '.md'],
			compilerOptions: {
				runes: ({ filename }) => (filename.includes('node_modules') ? undefined : true)
			},
			csp: {
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					// Svelte transitions and chart libraries set inline style attributes.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					// The explorer shows its previews in frames.
					'frame-ancestors': ['self']
				}
			}
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			// The address says it all, so no cookie is set.
			strategy: ['url', 'baseLocale'],
			urlPatterns: base ? [{ pattern: pattern(), localized }] : undefined,
			emitTsDeclarations: true
		})
	],
	server: { fs: { allow: ['generated'] } },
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
					include: ['src/**/*.spec.ts', 'generator/*.spec.js'],
					exclude: ['src/**/*.svelte.spec.ts']
				}
			}
		]
	}
});
