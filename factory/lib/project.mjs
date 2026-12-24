// Reads an existing project. Reports facts only; every decision stays with the caller.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FactoryError, STATE_FILE } from './compose.mjs';

const LOCKFILES = { 'bun.lock': 'bun', 'bun.lockb': 'bun', 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'package-lock.json': 'npm' };
const SKIP = new Set(['node_modules', '.git', '.svelte-kit', 'test-results', 'paraglide', '.vercel', '.netlify']);
// Output folders, unless they are part of the sources: `src/routes/build` is a page.
const OUTPUT = new Set(['build', 'dist', 'target']);

export const major = (range) => Number(/(\d+)/.exec(range ?? '')?.[1] ?? NaN);

export function readState(dir) {
	const path = join(dir, STATE_FILE);
	if (!existsSync(path)) return null;
	try {
		const state = JSON.parse(readFileSync(path, 'utf8'));
		const lists = [state.capabilities, state.without, state.locales];
		if (typeof state.name === 'string' && typeof state.preset === 'string' && lists.every(Array.isArray)) return state;
	} catch {
		// Reported below, like a file with missing fields.
	}
	throw new FactoryError(`${path} is damaged. Restore it from version control.`);
}

export function inspect(dir) {
	const manifest = join(dir, 'package.json');
	if (!existsSync(manifest)) return { dir, exists: false };
	const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
	const deps = { ...pkg.devDependencies, ...pkg.dependencies };
	const has = (path) => existsSync(join(dir, path));
	const pick = (...names) => Object.fromEntries(names.filter((name) => deps[name]).map((name) => [name, deps[name]]));
	const lockfiles = Object.keys(LOCKFILES).filter(has);
	return {
		dir,
		exists: true,
		name: pkg.name,
		epeios: readState(dir),
		packageManager: pkg.packageManager ?? (lockfiles.length ? LOCKFILES[lockfiles[0]] : null),
		lockfiles,
		versions: pick('svelte', '@sveltejs/kit', 'vite', 'typescript', 'tailwindcss', 'bits-ui', 'zod', 'vitest', '@playwright/test', '@supabase/supabase-js', '@supabase/ssr', '@inlang/paraglide-js'),
		adapter: Object.keys(deps).filter((name) => name.includes('/adapter-')),
		scripts: pkg.scripts ?? {},
		markers: {
			svelteConfig: has('svelte.config.js') || has('svelte.config.ts'),
			envDefinition: has('src/env.ts') || has('src/env.js'),
			libImport: Boolean(pkg.imports?.['#lib/*']),
			componentsJson: has('components.json'),
			supabase: has('supabase/config.toml'),
			tauri: has('src-tauri/tauri.conf.json'),
			serviceWorker: has('src/service-worker.ts') || has('src/service-worker/index.ts') || has('src/service-worker.js')
		}
	};
}

export function* sourceFiles(dir, prefix = '') {
	const entries = readdirSync(join(dir, prefix), { withFileTypes: true });
	for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
		if (SKIP.has(entry.name) || (OUTPUT.has(entry.name) && !/(^|\/)src(\/|$)/.test(prefix))) continue;
		const path = prefix ? `${prefix}/${entry.name}` : entry.name;
		if (entry.isDirectory()) yield* sourceFiles(dir, path);
		else if (entry.isFile() && /\.(svelte|[cm]?[jt]s|html|css|sql|json|toml|md|svx)$|(^|\/)(\.env[^/]*|\.gitignore|Dockerfile)$/.test(path)) yield path;
	}
}
