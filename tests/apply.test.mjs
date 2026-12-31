import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { add, create } from '../factory/lib/apply.mjs';
import { compose } from '../factory/lib/compose.mjs';
import { inspect } from '../factory/lib/project.mjs';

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
		mkdirSync(dirname(join(dir, path)), { recursive: true });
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

test('add brings back what the new files need from the base, and names what an older file lacks', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	rmSync(join(dir, 'src/lib/components/ui/alert'), { recursive: true });
	const pkg = JSON.parse(read('package.json'));
	delete pkg.dependencies.zod;
	writeFileSync(join(dir, 'package.json'), `${JSON.stringify(pkg, null, '\t')}\n`);
	writeFileSync(join(dir, 'src/lib/navigation.ts'), read('src/lib/navigation.ts').replace('export const address', 'const address'));

	const { manual, written } = add(dir, ['auth']);
	assert.ok(written.includes('src/lib/components/ui/alert/index.ts'));
	assert.ok(JSON.parse(read('package.json')).dependencies.zod);
	assert.deepEqual(manual.map(({ path }) => path), ['src/lib/navigation.ts']);
	assert.match(manual[0].reason, /import address from it/);
	assert.match(manual[0].lines, /^\+ export const address/m);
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
	assert.match(lines('playwright.config.ts'), /^\+\s+command: .*stub[\s\S]*?^\+\s+port: port \+ 10000\n\+\s+\},\n\+\s+\{/m);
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

const paraglide = { '@inlang/paraglide-js': '^3.5.0' };
const settings = (locales, baseLocale = 'en') => JSON.stringify({ baseLocale, locales });
const manualFor = (result, path) => result.manual.find((entry) => entry.path === path);

test('a checkout with Windows line ends counts as unchanged and keeps them', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const direct = compose({ name: 'my-app', preset: 'minimal', capabilities: ['charts', 'pwa'] });
	for (const path of ['package.json', 'src/app.html', 'src/routes/+layout.svelte', 'messages/en.json', 'epeios.json']) {
		writeFileSync(join(dir, path), read(path).replaceAll('\n', '\r\n'));
	}
	assert.deepEqual(add(dir, ['charts', 'pwa']).manual, []);
	for (const path of ['package.json', 'src/app.html', 'src/routes/+layout.svelte', 'messages/en.json', 'epeios.json']) {
		assert.equal(read(path), direct.files.get(path).replaceAll('\n', '\r\n'), path);
	}
});

test('asking again also shows open merges of what came along', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	const hooks = 'src/hooks.server.ts';
	writeFileSync(join(dir, hooks), `${read(hooks)}// mine\n`);
	for (let round = 0; round < 2; round += 1) {
		const { lines } = manualFor(add(dir, ['auth']), hooks);
		assert.match(lines, /^\+.*handleSupabase/m);
		assert.match(lines, /^\+.*handleAuth/m);
	}
});

test('an open merge is shown even if the same request names a capability the preset needs', () => {
	create(dir, { name: 'my-app', preset: 'fullstack' });
	writeFileSync(join(dir, 'src/app.html'), `${read('src/app.html')}<!-- mine -->\n`);
	add(dir, ['pwa']);
	assert.ok(manualFor(add(dir, ['auth', 'pwa']), 'src/app.html'));
});

test('files of a capability may be extended, replaced icons are not printed', () => {
	create(dir, { name: 'my-app', preset: 'minimal', capabilities: ['offline', 'pwa'] });
	writeFileSync(join(dir, 'src/lib/db.ts'), `${read('src/lib/db.ts')}// mine\n`);
	writeFileSync(join(dir, 'static/icon-192.png'), Buffer.from([137, 80, 78, 71, 0, 255]));
	const result = add(dir, ['offline', 'pwa']);
	assert.equal(manualFor(result, 'src/lib/db.ts'), undefined);
	assert.equal(manualFor(result, 'static/icon-192.png').lines, '');
});

test('the state keeps the version a project was created with, and other versions are mentioned', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	writeFileSync(join(dir, 'epeios.json'), JSON.stringify({ ...JSON.parse(read('epeios.json')), epeios: '0.0.1' }));
	writeFileSync(join(dir, 'src/app.html'), `${read('src/app.html')}<!-- mine -->\n`);
	assert.match(manualFor(add(dir, ['pwa']), 'src/app.html').reason, /0\.0\.1/);
	assert.equal(JSON.parse(read('epeios.json')).epeios, '0.0.1');
	assert.deepEqual(JSON.parse(read('epeios.json')).capabilities, ['pwa']);
});

test('package.json keeps the layout package managers write', () => {
	foreign();
	const pkg = { ...JSON.parse(read('package.json')), files: ['dist', 'src'], dependencies: { zod: '^4.0.0' } };
	writeFileSync(join(dir, 'package.json'), `${JSON.stringify(pkg, null, 4)}\n`);
	add(dir, ['offline']);
	const after = JSON.parse(read('package.json'));
	assert.equal(read('package.json'), `${JSON.stringify(after, null, 4)}\n`);
	assert.deepEqual(Object.keys(after.dependencies), ['dexie', 'zod']);
});

test('a foreign project gets only the texts the new files use, and hears about untranslated ones', () => {
	foreign({ 'project.inlang/settings.json': settings(['en', 'fr', 'de']), 'messages/en.json': '{ "nav_main": "Mine" }', 'messages/fr.json': '{}' }, paraglide);
	const { untranslated, setup } = add(dir, ['table']);
	const texts = JSON.parse(read('messages/en.json'));
	assert.equal(texts.nav_main, 'Mine');
	assert.ok(texts.table_filter);
	assert.ok(!('home_title' in texts) && !('app_name' in texts));
	assert.deepEqual(untranslated, ['fr']);
	assert.match(setup.join('\n'), /Texts for "de", which has no messages\/de\.json: .*table_filter/);
});

test('a foreign project gives its name to the new files', () => {
	// Supabase names its containers and volumes after `project_id`: two projects with one name share a database.
	for (const [name, id] of [['@acme/shop', 'acme-shop'], ['x'.repeat(62) + '-y', 'x'.repeat(62)], [undefined, 'app']]) {
		foreign();
		writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...JSON.parse(read('package.json')), name }));
		add(dir, ['supabase']);
		assert.ok(read('supabase/config.toml').includes(`project_id = "${id}"`), id);
		rmSync(dir, { recursive: true });
	}
});

test('commands for a foreign project use its package manager', () => {
	foreign({ 'package-lock.json': '{}' });
	const { packageManager, setup } = add(dir, ['supabase', 'table']);
	assert.equal(packageManager, 'npm');
	const { scripts } = JSON.parse(read('package.json'));
	assert.match(scripts['db:start'], /^npm run db:network && npx --yes supabase@\d/);
	// The local database has a known password, so its ports stay on this computer.
	assert.match(scripts['db:network'], /host_binding_ipv4=127\.0\.0\.1 theirs-local$/);
	for (const name of ['db:start', 'db:reset', 'db:test']) assert.ok(scripts[name].includes('--network-id theirs-local'), name);
	assert.match(setup.join('\n'), /npx --yes sv@1.10.0 add paraglide/);
	assert.doesNotMatch(read('package.json') + setup.join('\n'), /\bbunx?\b/);
	assert.equal(JSON.parse(read('package.json')).scripts.verify, undefined, 'only scripts of the capability');
});

test('add sees that other files already have the same role', () => {
	foreign({
		'src/routes/docs/[...path]/+page.js': '',
		'src/routes/login/+page.svelte': '<h1>Mine</h1>',
		'src/env.js': 'export const variables = {};\n',
		'src/service-worker.js': '// mine\n',
		'static/robots.txt': ''
	});
	const result = add(dir, ['auth', 'content', 'pwa', 'seo']);
	const refused = ['src/routes/(auth)/login/+page.server.ts', 'src/routes/docs/[...slug]/+page.svelte', 'src/routes/docs/[...slug]/+page.server.ts', 'src/routes/robots.txt/+server.ts'];
	for (const path of refused) {
		assert.ok(!existsSync(join(dir, path)), path);
		assert.match(manualFor(result, path).reason, /already serves/, path);
	}
	assert.ok(existsSync(join(dir, 'src/routes/sitemap.xml/+server.ts')));
	assert.ok(result.manual.every(({ path }) => !result.written.includes(path)), 'a file is either written or left to the user');
	assert.match(manualFor(result, 'src/env.js').lines, /SUPABASE_URL/);
	assert.match(manualFor(result, 'src/service-worker.js').lines, /^\+/);
	assert.ok(!existsSync(join(dir, 'src/service-worker/index.ts')));

	// Files of the first run are no obstacle for the second.
	rmSync(join(dir, 'src/routes/(auth)/signup/+page.server.ts'));
	assert.ok(add(dir, ['auth']).written.includes('src/routes/(auth)/signup/+page.server.ts'));
});

test('add names what the project\'s own helpers lack', () => {
	foreign({ 'src/lib/utils.js': 'export const twice = (n) => n * 2;\n' });
	const result = add(dir, ['table']);
	assert.ok(!existsSync(join(dir, 'src/lib/utils.ts')));
	const { reason, lines } = manualFor(result, 'src/lib/utils.js');
	assert.match(reason, /import .*\bcn\b/);
	assert.match(lines, /^\+ export function cn/m);
	assert.doesNotMatch(lines, /twice/, 'nothing asks to delete the code of the user');

	rmSync(dir, { recursive: true });
	foreign({ 'src/lib/utils.ts': `${compose({ name: 'x', preset: 'minimal' }).files.get('src/lib/utils.ts')}export const more = 1;\n` });
	assert.equal(manualFor(add(dir, ['table']), 'src/lib/utils.ts'), undefined);
});

test('a large file of the project costs neither time nor output', () => {
	foreign({ 'src/lib/db.ts': Array.from({ length: 50_000 }, (_, line) => `export const x${line} = ${line};`).join('\n') });
	const start = performance.now();
	const { lines } = manualFor(add(dir, ['offline']), 'src/lib/db.ts');
	assert.ok(performance.now() - start < 5000);
	assert.ok(lines.split('\n').length < 200);
});

test('a dry run refuses what the real run would refuse', { skip: process.platform === 'win32' }, () => {
	foreign();
	mkdirSync(join(root, 'outside'));
	symlinkSync(join(root, 'outside'), join(dir, 'src'));
	assert.throws(() => add(dir, ['charts'], { dryRun: true }), /symbolic link/);
});

test('the CLI refuses what it would otherwise ignore', () => {
	create(dir, { name: 'my-app', preset: 'minimal' });
	for (const [args, message] of [
		[['add', 'pwa', '--adapter', 'static', '--dir', dir], /"add" has no option --adapter/],
		[['audit', '--dir', dir], /"audit" has no option --dir/],
		[['audit', dir, 'other'], /Unexpected "other"/],
		[['audit', dir, '--topic', 'secruity'], /Unknown topic "secruity".*security/],
		[['add', 'nope', '--dir', dir], /Known: .*charts/],
		[['create', 'a', '--preset', 'minimal', '--locales', ','], /locale/],
		[['create', 'a', '--preset', 'minimal', '--locales', 'en,en'], /locale/],
		[['create', join(dir, 'package.json', 'x'), '--preset', 'minimal'], /package\.json/]
	]) {
		const { status, err } = run(...args);
		assert.equal(status, 2, args.join(' '));
		assert.match(err, message);
		assert.doesNotMatch(err, /\n\s+at /, 'no stack trace');
	}
	writeFileSync(join(dir, 'package.json'), '{ "name": ');
	for (const command of [['inspect', dir], ['audit', dir], ['add', 'pwa', '--dir', dir]]) {
		const { status, err } = run(...command);
		assert.equal(status, 2);
		assert.match(err, /package\.json is damaged/);
	}
});

test('inspect finds the lockfile of a workspace, but nothing outside the repository', () => {
	foreign();
	writeFileSync(join(root, 'pnpm-lock.yaml'), '');
	mkdirSync(join(dir, '.git'));
	assert.deepEqual(inspect(dir).lockfiles, []);
	rmSync(join(dir, '.git'), { recursive: true });
	mkdirSync(join(root, '.git'));
	assert.equal(inspect(dir).packageManager, 'pnpm');
});
