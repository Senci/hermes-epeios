import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
