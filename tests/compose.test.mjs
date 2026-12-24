import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FactoryError, compose, formatJson, loadModules, mergeJson, versions } from '../factory/lib/compose.mjs';

const modules = [...loadModules().values()];
const ids = (kind) => modules.filter((module) => module.kind === kind).map((module) => module.id);
const text = (result, path) => String(result.files.get(path));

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
			const rivals = (id) => loadModules().get(id).conflicts ?? [];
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
