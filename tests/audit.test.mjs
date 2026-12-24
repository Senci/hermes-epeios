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
	return audit(dir).findings;
}

test('generated projects have no errors apart from the missing lockfile', () => {
	for (const module of loadModules().values()) {
		if (module.kind !== 'presets') continue;
		const target = join(dir, module.id);
		create(target, { name: 'x', preset: module.id });
		const errors = audit(target).findings.filter(({ severity }) => severity === 'error');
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
