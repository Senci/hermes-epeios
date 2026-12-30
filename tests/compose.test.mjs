import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { FACTORY_ROOT, FactoryError, compose, formatJson, loadModules, mergeJson, versions } from '../factory/lib/compose.mjs';

const modules = [...loadModules().values()];
const ids = (kind) => modules.filter((module) => module.kind === kind).map((module) => module.id);
const text = (result, path) => String(result.files.get(path));

test('modules use only known keys and name only modules that exist', () => {
	// A key nobody reads would be ignored without a word, here and in every project.
	const content = ['dependencies', 'devDependencies', 'scripts', 'merge', 'slots', 'when', 'unless'];
	const allowed = {
		base: ['summary', ...content],
		adapters: ['summary', ...content],
		capabilities: ['summary', 'requires', 'conflicts', 'conflictReason', 'experimental', ...content],
		presets: ['summary', 'base', 'adapter', 'capabilities', 'required', 'conflicts', 'conflictReason', ...content]
	};
	const known = new Set(modules.map(({ id }) => id));
	const check = (part, keys, where) => {
		for (const key of Object.keys(part)) assert.ok(keys.includes(key), `${where}: unknown key "${key}"`);
		for (const key of ['when', 'unless']) {
			for (const [id, variant] of Object.entries(part[key] ?? {})) {
				assert.ok(known.has(id), `${where}: ${key} "${id}"`);
				check(variant, content, `${where} > ${key} ${id}`);
			}
		}
	};
	let folders = 0;
	for (const [kind, keys] of Object.entries(allowed)) {
		for (const entry of readdirSync(join(FACTORY_ROOT, kind))) {
			folders += 1;
			const module = JSON.parse(readFileSync(join(FACTORY_ROOT, kind, entry, 'module.json'), 'utf8'));
			check(module, keys, `${kind}/${entry}`);
			assert.ok(module.summary, `${kind}/${entry}: summary`);
			assert.equal(Boolean(module.conflicts), Boolean(module.conflictReason), `${kind}/${entry}: conflicts and conflictReason belong together`);
			for (const id of [...(module.requires ?? []), ...(module.conflicts ?? []), ...(module.capabilities ?? [])]) assert.ok(known.has(id), `${kind}/${entry}: ${id}`);
			for (const id of module.required ?? []) assert.ok(module.capabilities.includes(id), `${kind}/${entry}: required ${id}`);
		}
	}
	assert.equal(known.size, folders, 'two modules have the same name');
});

test('every preset composes and leaves no template syntax behind', () => {
	for (const preset of ids('presets')) {
		const result = compose({ name: 'sample-app', preset });
		assert.ok(result.files.has('package.json'), preset);
		for (const [path, content] of result.files) {
			assert.ok(!path.includes('_dot_'), path);
			if (/\.(png|ico|icns|woff2)$/.test(path)) continue;
			assert.doesNotMatch(String(content), /@@[a-z0-9.-]+@@|\{\{[A-Za-z]+\}\}/, `${preset}: ${path}`);
			if (path.endsWith('.json')) JSON.parse(content);
		}
	}
});

test('every capability composes on its own and next to every compatible one', () => {
	for (const first of ids('capabilities')) {
		for (const second of ids('capabilities')) {
			const rivals = (id) => modules.find((module) => module.id === id).conflicts ?? [];
			if (rivals(first).includes(second) || rivals(second).includes(first)) continue;
			const adapter = [first, second].some((id) => rivals(id).includes('node')) ? 'static' : 'node';
			if ([first, second].some((id) => rivals(id).includes(adapter))) continue;
			try {
				compose({ name: 'x', preset: 'minimal', capabilities: [first, second], adapter });
			} catch (error) {
				// A requirement of one may rule out the adapter the other needs. That must be explained.
				assert.ok(error instanceof FactoryError && /cannot be combined/.test(error.message), `${first}+${second}: ${error.message}`);
			}
		}
	}
});

test('every preset takes every capability or says why not, and its optional ones can be left out', () => {
	for (const preset of modules.filter(({ kind, base }) => kind === 'presets' && !base)) {
		const optional = preset.capabilities.filter((id) => !preset.required?.includes(id));
		for (const adapter of ids('adapters')) {
			for (const options of [{ without: optional }, ...ids('capabilities').map((id) => ({ capabilities: [id] }))]) {
				try {
					compose({ name: 'x', preset: preset.id, adapter, ...options });
				} catch (error) {
					assert.ok(error instanceof FactoryError && /cannot be combined/.test(error.message), `${preset.id} ${adapter} ${JSON.stringify(options)}: ${error.message}`);
				}
			}
		}
	}
});

test('output is deterministic', () => {
	const run = () => [...compose({ name: 'x', preset: 'minimal' }).files].map(([path, content]) => path + content).join();
	assert.equal(run(), run());
});

test('dependencies are pinned to exact versions', () => {
	for (const preset of ids('presets')) {
		const pkg = JSON.parse(text(compose({ name: 'x', preset }), 'package.json'));
		for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
			assert.match(version, /^\d+\.\d+\.\d+$/, name);
		}
	}
	for (const [name, { below }] of Object.entries(versions.ceilings)) {
		assert.ok(versions.packages[name].localeCompare(below, 'en', { numeric: true }) < 0, name);
	}
});

test('all locales have the same message keys', () => {
	for (const preset of ids('presets')) {
		const { files } = compose({ name: 'x', preset });
		if (!files.has('messages/en.json')) continue;
		const keys = (locale) => Object.keys(JSON.parse(files.get(`messages/${locale}.json`))).sort();
		assert.deepEqual(keys('de'), keys('en'), preset);
	}
	for (const module of modules) {
		assert.deepEqual(Object.keys(module.merge?.['messages/de.json'] ?? {}).sort(), Object.keys(module.merge?.['messages/en.json'] ?? {}).sort(), module.id);
	}
});

test('locales can be chosen and missing translations are reported', () => {
	const result = compose({ name: 'x', preset: 'minimal', locales: ['de', 'fr'] });
	const settings = JSON.parse(text(result, 'project.inlang/settings.json'));
	assert.equal(settings.baseLocale, 'de');
	assert.deepEqual(result.untranslated, ['fr']);
	assert.ok(!result.files.has('messages/en.json'));
});

test('bad input is refused with an explanation', () => {
	const cases = [
		[{ name: '../evil', preset: 'minimal' }, /not a valid project name/],
		[{ name: 'x', preset: 'nope' }, /Unknown preset "nope"/],
		[{ name: 'x', preset: 'minimal', capabilities: ['nope'] }, /Unknown capability "nope"/],
		[{ name: 'x', preset: 'minimal', capabilities: ['auth'], adapter: 'static' }, /cannot be combined/],
		[{ name: 'x', preset: 'dashboard', without: ['charts'] }, /depend on it/],
		[{ name: 'x', preset: 'minimal', locales: ['../x'] }, /not a locale tag/],
		[{ name: 'x', preset: 'hermes-desktop-app', capabilities: ['charts'] }, /takes no capabilities/]
	];
	for (const [options, message] of cases) {
		assert.throws(() => compose(options), (error) => error instanceof FactoryError && message.test(error.message));
	}
});

test('JSON helpers merge arrays without duplicates and keep long arrays readable', () => {
	assert.deepEqual(mergeJson({ a: [1], b: { c: 1 } }, { a: [1, 2], b: { d: 2 } }), { a: [1, 2], b: { c: 1, d: 2 } });
	assert.equal(formatJson({ a: ['x', 'y'] }), '{\n\t"a": ["x", "y"]\n}');
	assert.match(formatJson({ a: Array(20).fill('long-value') }), /\[\n\t\t"long-value",\n/);
	// Prettier fills exactly 100 columns, a tab counting as two. The comma of a following key counts too.
	const lines = (length, rest) => formatJson({ a: ['x'.repeat(length)], ...rest }).split('\n').length;
	assert.deepEqual([lines(89), lines(90), lines(88, { b: 1 }), lines(89, { b: 1 })], [3, 5, 4, 6]);
});

test('an import two modules need appears once, also inside a longer list', () => {
	for (const second of ids('capabilities').filter((id) => id !== 'tauri')) {
		const options = { name: 'x', preset: 'fullstack', capabilities: [second] };
		for (const [path, content] of compose(options).files) {
			if (!/\.(ts|svelte)$/.test(path)) continue;
			const imports = content.split('\n').filter((line) => /^\s*import .*;$/.test(line));
			assert.equal(new Set(imports).size, imports.length, `${second}: ${path}`);
		}
	}
});

test('builds load no code from the network', () => {
	for (const preset of ids('presets')) {
		const { files } = compose({ name: 'x', preset });
		if (!files.has('project.inlang/settings.json')) continue;
		for (const path of JSON.parse(text({ files }, 'project.inlang/settings.json')).modules) assert.match(path, /^\.\/node_modules\//);
	}
});

test('web apps can be built for a base path, desktop apps cannot', () => {
	for (const capabilities of [[], ['seo']]) {
		const config = (preset) => text(compose({ name: 'x', preset, capabilities }), 'vite.config.ts');
		assert.match(config('minimal'), capabilities.length ? /paths: \{ base, origin: / : /paths: \{ base \},/);
		assert.doesNotMatch(config('desktop-app'), /BASE_PATH|\bbase[,;]/);
	}
});

test('templates name no address that ignores the base path', () => {
	for (const preset of ids('presets')) {
		for (const [path, content] of compose({ name: 'x', preset, capabilities: preset === 'website' ? ['content', 'pwa'] : [] }).files) {
			if (!/^src\/.*\.(ts|svelte|html)$/.test(path) || /\.spec\.ts$/.test(path) || preset === 'hermes-desktop-app') continue;
			assert.doesNotMatch(String(content), /(?:href|src|action)=["']\/|(?:fetch|goto|redirect\(\s*30\d,)\(?\s*['"`]\//, `${preset}: ${path}`);
		}
	}
});

test('a conflict names the capability that brought in the other one', () => {
	assert.throws(() => compose({ name: 'x', preset: 'website', capabilities: ['auth'] }), /"supabase" \(needed by "auth"\) cannot be combined with "static"/);
	assert.throws(() => compose({ name: 'x', preset: 'website', capabilities: ['supabase'] }), /"supabase" cannot be combined with "static"/);
});

test('test servers listen on this computer only', () => {
	const servers = compose({ name: 'x', preset: 'ai-app', capabilities: ['auth'] });
	for (const path of ['tests/e2e/supabase-stub.mjs', 'tests/e2e/mock-model.mjs']) {
		assert.match(text(servers, path), /\.listen\(Number\(process\.argv\[2\]\), '127\.0\.0\.1'\)/, path);
	}
	assert.match(text(servers, 'playwright.config.ts'), /preview --host 127\.0\.0\.1 --port/);
	for (const preset of ids('presets')) {
		assert.match(text(compose({ name: 'x', preset }), 'vite.config.ts'), /api: \{ host: '127\.0\.0\.1' \}/, preset);
	}
});
