import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { create } from '../factory/lib/apply.mjs';
import { audit } from '../factory/lib/audit.mjs';
import { loadModules } from '../factory/lib/compose.mjs';

let dir;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'epeios-audit-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function project(files) {
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), typeof content === 'string' ? content : JSON.stringify(content));
	}
	return audit(dir);
}

test('generated projects have no errors apart from the missing lockfile', () => {
	for (const module of loadModules().values()) {
		if (module.kind !== 'presets') continue;
		const target = join(dir, module.id);
		create(target, { name: 'x', preset: module.id });
		const errors = audit(target).filter(({ severity }) => severity === 'error');
		assert.deepEqual(errors.map(({ id }) => id), ['no-lockfile'], `${module.id}: ${JSON.stringify(errors)}`);
	}
});

test('finds legacy code with its line', () => {
	const findings = project({
		'package.json': { devDependencies: { svelte: '^4.2.0', '@sveltejs/kit': '^2.5.0', tailwindcss: '^3.4.0' } },
		'src/routes/+page.svelte': "<script>\n\timport { page } from '$app/stores';\n\texport let name;\n\t$: upper = name.toUpperCase();\n</script>\n<button on:click={go}>{upper}</button>\n<slot />\n"
	});
	const line = (id) => findings.find((finding) => finding.id === id)?.line;
	assert.equal(line('kit2-app-stores'), 2);
	assert.equal(line('legacy-export-let'), 3);
	assert.equal(line('legacy-reactive'), 4);
	assert.equal(line('legacy-events'), 6);
	assert.equal(line('legacy-slot'), 7);
	for (const id of ['svelte-version', 'kit-version', 'tailwind-version', 'no-lockfile']) assert.ok(line(id), id);
});

test('finds tables without row level security, in any case and quoting', () => {
	const findings = project({
		'package.json': {},
		'supabase/migrations/1.sql': 'create table public.safe (id int);\nCREATE TABLE IF NOT EXISTS "public"."open_one" (id int);\ncreate table private.hidden (id int);\n',
		'supabase/migrations/2.sql': 'alter table public.safe enable row level security;\n'
	});
	assert.deepEqual(findings.filter(({ id }) => id === 'rls-missing').map(({ line, message }) => [line, message.split(' ')[0]]), [[2, 'public.open_one']]);
});

test('finds risky code, and ignores it in tests', () => {
	const files = {
		'package.json': {},
		'bun.lock': '',
		'src/hooks.server.ts': 'const s = await supabase.auth.getSession();\nredirect(303, url.searchParams.get("next"));\n',
		'src/a.spec.ts': 'supabase.auth.getSession();\n',
		'src/B.svelte': '{@html value}\n<input class="outline-none" /><input class="outline-none focus-visible:ring-2" />\n'
	};
	const findings = project(files);
	const count = (id) => findings.filter((finding) => finding.id === id).length;
	assert.equal(count('get-session-on-server'), 1);
	assert.equal(count('unvalidated-redirect'), 1);
	assert.equal(count('raw-html'), 1);
	assert.equal(count('outline-none'), 1);
	assert.equal(count('no-lockfile'), 0);
});

test('follows row level security through all migrations', () => {
	const findings = project({
		'package.json': {},
		'apps/web/supabase/migrations/1.sql':
			'create table implicit (id int);\n-- alter table implicit enable row level security;\ncreate table on_then_off (id int);\nalter table if exists on_then_off enable row level security;\ncreate table gone (id int);\n-- create table commented (id int);\ncreate table fine (id int);\nalter table fine enable row level security;\n',
		'apps/web/supabase/migrations/2.sql': 'alter table public.on_then_off disable row level security;\ndrop table if exists gone;\n'
	});
	const open = findings.filter(({ id }) => id === 'rls-missing').map(({ message }) => message.split(' ')[0]);
	assert.deepEqual(open.sort(), ['public.implicit', 'public.on_then_off']);
});

test('security definer needs a search_path, wherever it is written', () => {
	const body = 'as $$ select 1 $$';
	const findings = project({
		'package.json': {},
		'supabase/migrations/1.sql': `create function a() returns int language sql set search_path = '' security definer ${body};\ncreate function b() returns int language sql security definer ${body};\ncreate function c() returns int ${body} language sql security definer set search_path = '';\n`
	});
	assert.deepEqual(findings.filter(({ id }) => id === 'security-definer').map(({ line }) => line), [2]);
});

test('tells risky code from code that only looks like it', () => {
	const findings = project({
		'package.json': {},
		'src/env.ts': 'export const v = defineEnvVars({\n\tSTRIPE_SECRET_KEY: { public: true }\n});\n',
		'src/lib/client.ts': 'await supabase.auth.getSession();\n',
		'src/routes/build/+page.server.ts': "const next = url.searchParams.get('next');\nredirect(303, next);\n",
		'src/routes/safe/+page.server.ts': "// supabase.auth.getSession()\nconst next = safeNext(url.searchParams.get('next'));\nredirect(303, next);\n",
		'src/app.html': '<meta content="maximum-scale=10" />\n<meta content="user-scalable=0" />\n',
		'src/A.svelte': "<script>\n\timport '$lib/x.css';\n</script>\n<main tabindex=\"-1\" class=\"outline-none\"></main>\n<input class=\"focus:outline-none focus:ring-2\" />\n"
	});
	const at = (id) => findings.filter((finding) => finding.id === id).map(({ file, line }) => `${file}:${line}`);
	assert.deepEqual(at('secret-in-public-env'), ['src/env.ts:2']);
	assert.deepEqual(at('get-session-on-server'), []);
	assert.deepEqual(at('unvalidated-redirect'), ['src/routes/build/+page.server.ts:1']);
	assert.deepEqual(at('zoom-blocked'), ['src/app.html:2']);
	assert.deepEqual(at('kit2-lib-alias'), ['src/A.svelte:2']);
	assert.deepEqual(at('outline-none'), []);
});

test('stays fast on large files', () => {
	const start = performance.now();
	project({ 'package.json': {}, 'src/Blank.svelte': '\n'.repeat(80_000), 'src/Many.svelte': '{@html x}\n'.repeat(20_000), 'src/long.ts': `const a = '${'x '.repeat(200_000)}';` });
	assert.ok(performance.now() - start < 3000);
});

test('knows the patterns that are fine, and the ones that hide', () => {
	const findings = project({
		'package.json': {},
		'.env.example': '# Never PUBLIC_SECRET_KEY\nPUBLIC_SECRET_TOKEN=\n',
		'src/hooks.server.ts': 'const { data } = await supabase.auth.getSession();\nconst { data: user } = await supabase.auth.getUser();\n',
		'src/lib/data.remote.ts': 'await supabase.auth\n\t.getSession();\n',
		'src/routes/test/+server.ts': "redirect(303, url.searchParams.get('next'));\n",
		'src/routes/safe/+server.ts': "redirect(303, safeNext(url.searchParams.get('next')));\n",
		'src/A.svelte': '<main class="outline-none" tabindex="-1"></main>\n<svelte:head><meta name="viewport" content="user-scalable=no" /></svelte:head>\n<Child on:myEvent />\n',
		'src/app.html': "<meta http-equiv=\"Content-Security-Policy\" content=\"script-src 'unsafe-eval'\" />\n",
		'playwright-report/index.html': '<meta content="user-scalable=no" />\n',
		'supabase/migrations/1.sql': 'create table a (id int);\nalter table a enable row level security;\ncreate unlogged table b (id int);\ncreate policy p on a for insert with check (true);\n',
		'supabase/migrations/2.sql': 'create table if not exists a (id int);\n'
	});
	const at = (id) => findings.filter((finding) => finding.id === id).map(({ file, line }) => `${file}:${line}`);
	assert.deepEqual(at('secret-in-public-env'), ['.env.example:2']);
	assert.deepEqual(at('get-session-on-server'), ['src/lib/data.remote.ts:1']);
	assert.deepEqual(at('unvalidated-redirect'), ['src/routes/test/+server.ts:1']);
	assert.deepEqual(at('outline-none'), []);
	assert.deepEqual(at('zoom-blocked'), ['src/A.svelte:2']);
	assert.deepEqual(at('legacy-events'), ['src/A.svelte:3']);
	assert.deepEqual(at('unsafe-eval'), ['src/app.html:1']);
	assert.deepEqual(at('rls-missing'), ['supabase/migrations/1.sql:3']);
	assert.deepEqual(at('policy-using-true'), ['supabase/migrations/1.sql:4']);
});
