// Generates projects and runs their own `verify`, exactly as a user would.
//   node scripts/verify-apps.mjs                    every preset and the extra combinations
//   node scripts/verify-apps.mjs dashboard website  only these
//   node scripts/verify-apps.mjs dashboard --keep   leaves the project in place and says where
//   node scripts/verify-apps.mjs --list             names as JSON, for the CI matrix
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { add, create } from '../factory/lib/apply.mjs';
import { loadModules } from '../factory/lib/compose.mjs';

const cases = Object.fromEntries(
	[...loadModules().values()].filter(({ kind }) => kind === 'presets').map(({ id }) => [id, { preset: id }])
);
// Combinations the presets alone do not cover. `later` goes through `add`.
Object.assign(cases, {
	'dashboard-auth': { preset: 'dashboard', capabilities: ['auth'] },
	'added-later': { preset: 'minimal', later: ['charts', 'table', 'flow', 'offline', 'pwa', 'seo', 'content'] },
	'dashboard-everything': { preset: 'dashboard', capabilities: ['auth', 'ai', 'content', 'seo', 'pwa', 'offline', 'flow'] },
	'desktop-docs': { preset: 'desktop-app', capabilities: ['content'] },
	'ai-auth-seo': { preset: 'ai-app', capabilities: ['auth', 'seo'] },
	experimental: { preset: 'minimal', capabilities: ['experimental'] },
	'fullstack-ai': { preset: 'fullstack', capabilities: ['ai', 'content', 'flow', 'pwa', 'seo'] },
	// Below a path, as on GitHub Pages: one project for each adapter.
	'base-path': { preset: 'website', capabilities: ['content', 'pwa'], basePath: '/some/path' },
	'base-path-server': { preset: 'ai-app', capabilities: ['auth', 'content', 'pwa', 'seo'], basePath: '/some/path' },
	'without-seo': { preset: 'website', without: ['seo'], capabilities: ['charts', 'table', 'flow', 'offline'] },
	'one-locale': { preset: 'website', locales: ['en'] },
	'german-first': { preset: 'fullstack', capabilities: ['content', 'seo', 'pwa'], locales: ['de', 'en'] }
});

const args = process.argv.slice(2);
if (args.includes('--list')) {
	console.log(JSON.stringify(Object.keys(cases)));
	process.exit();
}
const keep = args.includes('--keep');
const names = args.filter((arg) => !arg.startsWith('--'));
const unknown = names.filter((name) => !cases[name]);
if (unknown.length) throw new Error(`Unknown: ${unknown.join(', ')}. Known: ${Object.keys(cases).join(', ')}.`);

const failed = [];
for (const name of names.length ? names : Object.keys(cases)) {
	const { later, basePath, ...options } = cases[name];
	const env = basePath ? { ...process.env, BASE_PATH: basePath } : process.env;
	const root = mkdtempSync(join(tmpdir(), `epeios-${name}-`));
	const dir = join(root, name);
	create(dir, { name, ...options });
	if (later) {
		const { manual } = add(dir, later);
		if (manual.length) throw new Error(`${name}: add left manual work in an untouched project.`);
	}
	console.log(`\n=== ${name}`);
	const steps = [['git', 'init', '-q'], ['bun', 'install'], ['bun', 'run', 'prettier', '--check', '.'], ['bun', 'run', 'verify']];
	const broken = steps.find(([command, ...rest]) => spawnSync(command, rest, { cwd: dir, env, stdio: 'inherit' }).status !== 0);
	if (broken) failed.push(`${name}: ${broken.join(' ')}`);
	if (keep) console.log(`kept in ${dir}`);
	else rmSync(root, { recursive: true, force: true });
}
console.log(failed.length ? `\nFAILED\n${failed.join('\n')}` : '\nAll projects verified.');
process.exitCode = failed.length ? 1 : 0;
