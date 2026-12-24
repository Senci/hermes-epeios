// Reads an existing project. Reports facts only; every decision stays with the caller.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FactoryError, STATE_FILE } from './compose.mjs';

const LOCKFILES = { 'bun.lock': 'bun', 'bun.lockb': 'bun', 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'package-lock.json': 'npm' };
const SKIP = new Set(['node_modules', '.git', '.svelte-kit', 'test-results', 'paraglide', '.vercel', '.netlify', 'playwright-report', 'coverage']);
// Output folders, unless they are part of the sources: `src/routes/build` is a page.
const OUTPUT = new Set(['build', 'dist', 'target']);

/** Text with LF line ends and without a byte order mark, so that a checkout on Windows compares equal. */
export const readText = (path) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');

export function parseJson(text, path) {
	try {
		const value = JSON.parse(text);
		if (value && typeof value === 'object') return value;
	} catch {
		// Reported below, like a file that holds something else than an object.
	}
	throw new FactoryError(`${path} is damaged: it is not valid JSON.`);
}

export const readJson = (path) => parseJson(readText(path), path);

/** In a workspace the lockfile is at the root of the repository, not next to the package. */
function findLockfiles(dir) {
	const at = (folder) => Object.keys(LOCKFILES).filter((name) => existsSync(join(folder, name)));
	const folders = [dir];
	while (!existsSync(join(folders.at(-1), '.git'))) {
		const parent = dirname(folders.at(-1));
		// Not a repository: whatever lies further up does not belong to the project.
		if (parent === folders.at(-1)) return at(dir);
		folders.push(parent);
	}
	return folders.map(at).find((found) => found.length > 0) ?? [];
}

export const major = (range) => Number(/(\d+)/.exec(range ?? '')?.[1] ?? NaN);

function readState(dir) {
	const path = join(dir, STATE_FILE);
	if (!existsSync(path)) return null;
	const state = readJson(path);
	const lists = [state.capabilities, state.without, state.locales];
	if (typeof state.name === 'string' && typeof state.preset === 'string' && lists.every(Array.isArray)) return state;
	throw new FactoryError(`${path} is damaged. Restore it from version control.`);
}

export function inspect(dir) {
	const manifest = join(dir, 'package.json');
	if (!existsSync(manifest)) return { dir, exists: false };
	const pkg = readJson(manifest);
	const deps = { ...pkg.devDependencies, ...pkg.dependencies };
	const has = (path) => existsSync(join(dir, path));
	const pick = (...names) => Object.fromEntries(names.filter((name) => deps[name]).map((name) => [name, deps[name]]));
	const lockfiles = findLockfiles(dir);
	return {
		dir,
		exists: true,
		name: pkg.name,
		epeios: readState(dir),
		packageManager: pkg.packageManager ?? LOCKFILES[lockfiles[0]] ?? (has('pnpm-workspace.yaml') ? 'pnpm' : null),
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
