import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { compose, loadModules, versions } from '../factory/lib/compose.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const names = readdirSync(new URL('skills', root)).sort();

const expected = [
	'accessibility', 'ai-app', 'auditing', 'authentication', 'dashboard', 'deployment', 'design-system', 'desktop-app',
	'feature', 'fullstack', 'hermes-desktop-app', 'i18n', 'interactive-tool', 'knowledge-base', 'modernization', 'pwa',
	'responsive-design', 'scaffold', 'supabase', 'testing', 'website'
];

test('all skills are there', () => assert.deepEqual(names, expected));

for (const name of names) {
	test(`skill ${name} follows the Agent Skills format`, () => {
		const text = read(`skills/${name}/SKILL.md`);
		const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]+)$/.exec(text);
		const field = (key) => new RegExp(`^${key}: "?(.*?)"?$`, 'm').exec(head)?.[1];
		assert.equal(field('name'), name);
		// Hermes cuts descriptions in its skill index at 60 characters.
		assert.ok(field('description').length <= 60 && field('description').endsWith('.'));
		// Portable plugins allow only a flat string map under `metadata`; a nested one drops the skill.
		for (const line of /^metadata:\n((?: {2}.*\n?)+)/m.exec(head)[1].trimEnd().split('\n')) {
			assert.match(line, /^ {2}[a-z-]+: [^{[]+$/);
		}
		assert.ok(body.length < 6000, `${body.length} characters: move detail into references/`);
		for (const heading of ['## When to use', '## Pitfalls']) assert.ok(body.includes(heading), heading);
		assert.match(body, /Done when/);
		for (const [, path] of body.matchAll(/`(references\/[^`]+)`/g)) {
			assert.ok(existsSync(new URL(`skills/${name}/${path}`, root)), path);
		}
	});

	test(`skill ${name} names only modules and skills that exist`, () => {
		const text = read(`skills/${name}/SKILL.md`);
		const modules = loadModules();
		for (const [, id] of text.matchAll(/--preset ([a-z][a-z-]*)/g)) assert.equal(modules.get(id)?.kind, 'presets', id);
		for (const [, id] of text.matchAll(/(?:epeios\.mjs"|epeios) add ([a-z][a-z-]*)/g)) assert.equal(modules.get(id)?.kind, 'capabilities', id);
		for (const [, id] of text.matchAll(/skill `([a-z0-9-]+)`/g)) assert.ok(names.includes(id), id);
	});
}

test('the MCP server is pinned and versions agree', () => {
	const { mcpServers } = JSON.parse(read('mcp.json'));
	assert.match(mcpServers.svelte.args.at(-1), /^@sveltejs\/mcp@\d+\.\d+\.\d+$/);
	// Both tell users what the plugin starts.
	for (const path of ['README.md', 'docs/catalog-entry.yaml']) assert.ok(read(path).includes(mcpServers.svelte.args.join(' ')), path);
	const { version } = JSON.parse(read('plugin.json'));
	assert.match(read('CHANGELOG.md'), new RegExp(`^## ${version.replaceAll('.', '\\.')}\\b`, 'm'));
});

test('skills run command-line tools in the versions we checked', () => {
	const mcp = /@([\d.]+)$/.exec(JSON.parse(read('mcp.json')).mcpServers.svelte.args.at(-1))[1];
	for (const name of names) {
		for (const file of readdirSync(new URL(`skills/${name}`, root), { recursive: true }).filter((path) => path.endsWith('.md'))) {
			const text = read(`skills/${name}/${file.replaceAll('\\', '/')}`);
			for (const [, tool, version] of text.matchAll(/\b(?:bunx|npx(?: -y)?) (@?[a-z][\w/-]*)(?:@([\d.]+|[a-z]+))?/g)) {
				// Installed by the project itself, so its lockfile decides.
				if (tool === 'playwright' || text.includes(`${tool}@<version>`)) continue;
				assert.equal(version, tool === '@sveltejs/mcp' ? mcp : versions.tools[tool], `${name}/${file}: ${tool}`);
			}
		}
	}
});

test('the settings have the defaults of the generator, are documented, and every skill that creates reads them', () => {
	const { config_schema: schema } = JSON.parse(read('plugin.json')).extensions['com.nousresearch.hermes'];
	assert.deepEqual(compose({ name: 'x', preset: 'minimal' }).state.locales, schema.locales.default.split(','));
	for (const key of Object.keys(schema)) {
		for (const path of ['README.md', 'docs/how-to/settings.md']) assert.ok(read(path).includes(`| \`${key}\` |`), `${path}: ${key}`);
	}
	for (const name of names) {
		const text = read(`skills/${name}/SKILL.md`);
		if (/ create "<dir>"/.test(text)) assert.ok(text.includes('hermes config get plugins.entries.epeios.settings'), name);
	}
});
