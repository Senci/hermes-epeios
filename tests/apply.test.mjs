import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { add, create } from '../factory/lib/apply.mjs';
import { compose } from '../factory/lib/compose.mjs';

const cli = fileURLToPath(new URL('../skills/scaffold/scripts/epeios.mjs', import.meta.url));
let root;
let dir;
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'epeios-'));
	dir = join(root, 'my-app');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (path) => readFileSync(join(dir, path), 'utf8');
const run = (...args) => {
	const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: root });
	return { status: result.status, out: result.stdout, err: result.stderr };
};

test('add gives the same project as choosing the capability at creation', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const result = add(dir, ['charts', 'offline']);
	assert.deepEqual(result.manual, []);
	const direct = compose({ name: 'my-app', preset: 'minimal', capabilities: ['charts', 'offline'] });
	for (const [path, content] of direct.files) assert.ok(Buffer.from(content).equals(readFileSync(join(dir, path))), path);
});

test('add never overwrites a file the user changed', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const mine = `${read('src/hooks.server.ts')}// mine\n`;
	writeFileSync(join(dir, 'src/hooks.server.ts'), mine);
	const pkg = JSON.parse(read('package.json'));
	pkg.dependencies['my-package'] = '1.0.0';
	pkg.scripts.dev = 'vite dev --host';
	writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));

	const { manual } = add(dir, ['supabase']);
	assert.equal(read('src/hooks.server.ts'), mine);
	assert.match(manual.find(({ path }) => path === 'src/hooks.server.ts').lines, /supabase/);
	const after = JSON.parse(read('package.json'));
	assert.equal(after.dependencies['my-package'], '1.0.0');
	assert.equal(after.scripts.dev, 'vite dev --host');
	assert.ok(after.dependencies['@supabase/ssr']);
});

test('add brings a capability with its components into a foreign SvelteKit 3 project', () => {
	mkdirSync(join(dir, 'src'), { recursive: true });
	const pkg = { name: 'theirs', type: 'module', imports: { '#lib/*': './src/lib/*' }, devDependencies: { '@sveltejs/kit': '^3.2.0', svelte: '^5.60.0' } };
	writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
	const result = add(dir, ['table']);
	assert.equal(result.owned, false);
	assert.ok(existsSync(join(dir, 'src/lib/components/ui/table/index.ts')));
	assert.ok(existsSync(join(dir, 'src/lib/utils.ts')));
	assert.ok(!existsSync(join(dir, 'epeios.json')));
	const after = JSON.parse(read('package.json'));
	assert.equal(after.devDependencies.svelte, '^5.60.0');
	assert.ok(after.dependencies['@tanstack/svelte-table']);
});

test('the CLI explains refusals and uses exit codes', () => {
	assert.equal(run('list').status, 0);
	assert.equal(run('create', 'demo', '--preset', 'minimal', '--dry-run').status, 0);
	assert.ok(!existsSync(join(root, 'demo')));
	assert.equal(run('create', 'demo', '--preset', 'minimal').status, 0);
	const again = run('create', 'demo', '--preset', 'minimal');
	assert.equal(again.status, 2);
	assert.match(again.err, /not empty/);
	assert.equal(run('bogus').status, 2);
	assert.equal(run('create', 'demo2', '--bogus').status, 2);

	mkdirSync(join(root, 'old'));
	writeFileSync(join(root, 'old/package.json'), JSON.stringify({ devDependencies: { '@sveltejs/kit': '^2.20.0' } }));
	const old = run('add', 'charts', '--dir', 'old');
	assert.equal(old.status, 2);
	assert.match(old.err, /Modernize first/);
	assert.equal(JSON.parse(run('list', '--json').out).some(({ id }) => id === 'fullstack'), true);
});

function foreign(files = {}, extra = {}) {
	const pkg = { name: 'theirs', type: 'module', imports: { '#lib/*': './src/lib/*' }, devDependencies: { '@sveltejs/kit': '^3.2.0', svelte: '^5.60.0', ...extra } };
	for (const [path, content] of Object.entries({ 'package.json': `${JSON.stringify(pkg, null, 2)}\n`, ...files })) {
		mkdirSync(join(dir, path, '..'), { recursive: true });
		writeFileSync(join(dir, path), content);
	}
}

test('add installs everything the new files import, and names what else is missing', () => {
	foreign();
	const { setup, written } = add(dir, ['table']);
	const pkg = JSON.parse(read('package.json'));
	const known = { ...pkg.dependencies, ...pkg.devDependencies };
	for (const path of written.filter((file) => /\.(svelte|ts)$/.test(file))) {
		for (const [, name] of read(path).matchAll(/from\s+['"]((?:@[\w-]+\/)?[a-z][\w-]*)/g)) assert.ok(known[name], `${path}: ${name}`);
		for (const [, file] of read(path).matchAll(/from\s+['"]#lib\/([^'"]+)/g)) {
			if (file.startsWith('paraglide/')) continue;
			assert.ok(existsSync(join(dir, 'src/lib', file)) || existsSync(join(dir, 'src/lib', file.replace(/\.js$/, '.ts'))), `${path}: ${file}`);
		}
	}
	assert.match(setup.join('\n'), /Paraglide/);
	assert.match(setup.join('\n'), /theme colours/);
	assert.match(setup.join('\n'), /vitest/);
	assert.ok(!written.some((path) => path.includes('.spec.')));
	assert.match(read('package.json'), /^ {2}"name"/m, 'keeps the indentation');
});

test('add does not create a second route for an address that exists', () => {
	foreign({ 'src/routes/login/+page.svelte': '<h1>Mine</h1>', 'src/routes/+layout.server.js': 'export const load = () => ({});' });
	const { manual, written } = add(dir, ['auth']);
	assert.ok(!written.includes('src/routes/(auth)/login/+page.svelte'));
	assert.ok(!written.includes('src/routes/+layout.server.ts'));
	assert.match(manual.find(({ path }) => path === 'src/routes/(auth)/login/+page.svelte').reason, /src\/routes\/login\/\+page\.svelte already/);
});

test('add never writes through a symbolic link that leaves the project', { skip: process.platform === 'win32' }, () => {
	const outside = join(root, 'outside');
	mkdirSync(outside);
	foreign({ 'src/app.html': '' });
	symlinkSync(outside, join(dir, 'src/lib'));
	const before = read('package.json');
	assert.throws(() => add(dir, ['charts']), /symbolic link/);
	assert.equal(read('package.json'), before, 'nothing is written at all');
	rmSync(join(dir, 'src/lib'));
	mkdirSync(join(dir, 'src/lib'));
	symlinkSync(join(outside, 'new.ts'), join(dir, 'src/lib/db.ts'));
	assert.throws(() => add(dir, ['offline']), /symbolic link/);
});

test('open merges and lost files show up again when asked again, finished ones do not', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const hooks = 'src/hooks.server.ts';
	writeFileSync(join(dir, hooks), `${read(hooks)}// mine\n`);
	const find = (result) => result.manual.find(({ path }) => path === hooks);
	assert.ok(find(add(dir, ['auth'])));
	rmSync(join(dir, 'src/lib/server/auth.ts'));
	const again = add(dir, ['auth']);
	assert.ok(find(again));
	assert.ok(again.written.includes('src/lib/server/auth.ts'));

	const merged = compose({ name: 'my-app', preset: 'minimal', capabilities: ['auth'] }).files.get(hooks);
	writeFileSync(join(dir, hooks), `${merged}// mine\n`);
	assert.equal(find(add(dir, ['auth'])), undefined);
});

test('merge instructions are a diff: repeated lines, removals and changed scripts included', () => {
	create(dir, { name: 'my-app', preset: 'ai-app' });
	for (const path of ['src/lib/server/chat-access.ts', 'playwright.config.ts']) writeFileSync(join(dir, path), `${read(path)}// mine\n`);
	const pkg = JSON.parse(read('package.json'));
	pkg.scripts.check = 'my-check';
	writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, '\t'));
	const { manual } = add(dir, ['auth', 'pwa']);
	const lines = (path) => manual.find((entry) => entry.path === path).lines;
	assert.match(lines('src/lib/server/chat-access.ts'), /^- export const mayChat/m);
	assert.match(lines('playwright.config.ts'), /^\+\s+command: .*stub[\s\S]*?^\+\s+reuseExistingServer.*\n\+\s+\},\n\+\s+\{/m);
	assert.match(lines('package.json'), /"check"/);
	assert.equal(JSON.parse(read('package.json')).scripts.check, 'my-check');
});

test('texts are merged key by key, also for a language added later', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const settings = JSON.parse(read('project.inlang/settings.json'));
	settings.locales.push('fr');
	writeFileSync(join(dir, 'project.inlang/settings.json'), JSON.stringify(settings, null, '\t'));
	writeFileSync(join(dir, 'messages/fr.json'), JSON.stringify({ app_name: 'Mon app' }));
	const en = { ...JSON.parse(read('messages/en.json')), home_title: 'Mine' };
	writeFileSync(join(dir, 'messages/en.json'), JSON.stringify(en));
	const result = add(dir, ['auth']);
	assert.equal(JSON.parse(read('messages/en.json')).home_title, 'Mine');
	assert.ok(JSON.parse(read('messages/en.json')).auth_login);
	assert.equal(JSON.parse(read('messages/fr.json')).app_name, 'Mon app');
	assert.ok(JSON.parse(read('messages/fr.json')).auth_login);
	assert.deepEqual(result.untranslated, ['fr']);
});

test('odd names, targets and state files are handled without a crash', () => {
	assert.equal(run('create', 'My App!', '--preset', 'minimal').status, 0);
	assert.equal(JSON.parse(readFileSync(join(root, 'My App!/package.json'))).name, 'my-app');
	assert.equal(run('create', '3d', '--preset', 'desktop-app').status, 0);
	assert.match(readFileSync(join(root, '3d/src-tauri/Cargo.toml'), 'utf8'), /name = "app-3d"[\s\S]*name = "app_3d_lib"/);
	writeFileSync(join(root, 'file'), '');
	const file = run('create', 'file', '--preset', 'minimal');
	assert.equal(file.status, 2);
	assert.match(file.err, /not a directory/);
	for (const content of ['{', '{}']) {
		writeFileSync(join(root, '3d/epeios.json'), content);
		const damaged = run('add', 'charts', '--dir', '3d');
		assert.equal(damaged.status, 2);
		assert.match(damaged.err, /damaged/);
	}
});
