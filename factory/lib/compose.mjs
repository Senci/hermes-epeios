// Turns a selection of modules into a map of project files. Pure: nothing here touches the target.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FACTORY_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const STATE_FILE = 'epeios.json';

const BINARY = /\.(png|ico|icns|woff2)$/;
const SLOT_LINE = /^([ \t]*)@@([a-z0-9.-]+)@@[ \t]*\r?\n?/gm;
const INLINE = /\{\{([A-Za-z]+)\}\}/g;

export class FactoryError extends Error {}

/** Closes the gaps slots leave, so that untouched output passes Prettier. */
const tidy = (text, isCode) =>
	(isCode ? text.replace(/,(\n\s*[\]}])/g, '$1') : text)
		.replace(/^\n+/, '')
		.replace(/\n{3,}/g, '\n\n')
		.replace(/\{\n[ \t]*\n?[ \t]*\}/g, '{}')
		.replace(/\n+$/, '\n');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const versions = readJson(join(FACTORY_ROOT, 'versions.json'));
export const factoryVersion = readJson(join(dirname(FACTORY_ROOT), 'plugin.json')).version;

function walk(dir) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name))
		.sort();
}

export function loadModules() {
	const modules = new Map();
	for (const kind of ['base', 'adapters', 'capabilities', 'presets']) {
		for (const entry of readdirSync(join(FACTORY_ROOT, kind), { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const dir = join(FACTORY_ROOT, kind, entry.name);
			modules.set(entry.name, { id: entry.name, kind, dir, ...readJson(join(dir, 'module.json')) });
		}
	}
	return modules;
}

/** Resolves requirements depth-first, so a module always comes after what it builds on. */
export function resolveSelection({ preset, capabilities = [], without = [], adapter }) {
	const modules = loadModules();
	const get = (id, kind) => {
		const found = modules.get(id);
		if (!found || (kind && found.kind !== kind)) {
			const known = [...modules.values()].filter((m) => !kind || m.kind === kind).map((m) => m.id);
			throw new FactoryError(`Unknown ${kind ?? 'module'} "${id}". Known: ${known.join(', ')}.`);
		}
		return found;
	};

	const presetModule = get(preset, 'presets');
	for (const id of without) {
		if (!presetModule.capabilities.includes(id)) {
			throw new FactoryError(`--without ${id}: preset "${preset}" does not include it.`);
		}
		if (presetModule.required?.includes(id)) {
			throw new FactoryError(`--without ${id}: the pages of preset "${preset}" depend on it.`);
		}
	}
	const wanted = [...presetModule.capabilities.filter((id) => !without.includes(id)), ...capabilities];
	const ordered = [];
	const visit = (id, trail = []) => {
		if (trail.includes(id)) throw new FactoryError(`Circular requirement: ${[...trail, id].join(' > ')}`);
		if (ordered.includes(id)) return;
		for (const need of get(id, 'capabilities').requires ?? []) visit(need, [...trail, id]);
		ordered.push(id);
	};
	for (const id of wanted) visit(id);
	for (const id of without) {
		if (ordered.includes(id)) throw new FactoryError(`--without ${id}: another selected capability requires it.`);
	}

	const base = presetModule.base ?? ['common', 'kit'];
	if (!base.includes('kit') && ordered.length > 0) {
		throw new FactoryError(`Preset "${preset}" is not a SvelteKit app, so it takes no capabilities.`);
	}
	const chosenAdapter = base.includes('kit') ? (adapter ?? presetModule.adapter) : null;
	if (adapter && !chosenAdapter) throw new FactoryError(`Preset "${preset}" has no adapter.`);
	if (chosenAdapter) get(chosenAdapter, 'adapters');

	const selection = [...base, chosenAdapter, ...ordered, preset].filter(Boolean);
	for (const id of selection) {
		for (const rival of modules.get(id).conflicts ?? []) {
			if (selection.includes(rival)) {
				throw new FactoryError(`"${id}" cannot be combined with "${rival}": ${modules.get(id).conflictReason}`);
			}
		}
	}
	return { modules: selection.map((id) => modules.get(id)), capabilities: ordered, adapter: chosenAdapter };
}

export function mergeJson(target, patch) {
	for (const [key, value] of Object.entries(patch)) {
		if (Array.isArray(value) && Array.isArray(target[key])) {
			target[key] = [...new Set([...target[key], ...value])];
		} else if (value && typeof value === 'object' && !Array.isArray(value)) {
			target[key] = mergeJson(target[key] ?? {}, value);
		} else {
			target[key] = value;
		}
	}
	return target;
}

/** Prettier's JSON layout: objects always expand, arrays stay on one line when they fit. */
export function formatJson(value, indent = '', lead = 0) {
	const inner = `${indent}\t`;
	if (Array.isArray(value)) {
		const flat = `[${value.map((item) => JSON.stringify(item)).join(', ')}]`;
		const scalar = value.every((item) => item === null || typeof item !== 'object');
		if (value.length === 0 || (scalar && indent.length * 2 + lead + flat.length < 100)) return flat;
		return `[\n${value.map((item) => inner + formatJson(item, inner)).join(',\n')}\n${indent}]`;
	}
	if (value && typeof value === 'object') {
		const entries = Object.entries(value);
		if (entries.length === 0) return '{}';
		const lines = entries.map(([key, item]) => {
			const name = `${JSON.stringify(key)}: `;
			return inner + name + formatJson(item, inner, name.length + 1);
		});
		return `{\n${lines.join(',\n')}\n${indent}}`;
	}
	return JSON.stringify(value);
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => (a < b ? -1 : 1)));

function pin(names = []) {
	return Object.fromEntries(
		names.map((name) => {
			if (!versions.packages[name]) throw new FactoryError(`No pinned version for ${name}.`);
			return [name, versions.packages[name]];
		})
	);
}

/** Merges a module's base definition with its `when` / `unless` variants. */
function variants(module, selected) {
	return [
		module,
		...Object.entries(module.when ?? {}).flatMap(([id, extra]) => (selected.has(id) ? [extra] : [])),
		...Object.entries(module.unless ?? {}).flatMap(([id, extra]) => (selected.has(id) ? [] : [extra]))
	];
}

export function compose(options) {
	const { name, preset, locales = ['en', 'de'] } = options;
	if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) {
		throw new FactoryError(`"${name}" is not a valid project name (lowercase letters, digits, hyphens).`);
	}
	for (const locale of locales) {
		if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(locale)) throw new FactoryError(`"${locale}" is not a locale tag.`);
	}
	const { modules, capabilities, adapter } = resolveSelection(options);
	const selected = new Set(modules.map((module) => module.id));
	const slots = {};
	const files = new Map();
	const json = {};

	for (const module of modules) {
		for (const part of variants(module, selected)) {
			for (const [slot, content] of Object.entries(part.slots ?? {})) {
				const text = Array.isArray(content) ? content.join('\n') : content;
				// Two modules may need the same import.
				if (slot.endsWith('.imports') && slots[slot]?.some((entry) => entry.text === text)) continue;
				(slots[slot] ??= []).push({ module: module.id, text });
			}
			for (const [file, patch] of Object.entries(part.merge ?? {})) {
				json[file] = mergeJson(json[file] ?? {}, structuredClone(patch));
			}
			json['package.json'] = mergeJson(json['package.json'] ?? {}, {
				scripts: part.scripts ?? {},
				dependencies: pin(part.dependencies),
				devDependencies: pin(part.devDependencies)
			});
		}
		const root = join(module.dir, 'files');
		for (const path of walk(root)) {
			// `_dot_` keeps template dotfiles visible in the plugin repository and to reviewers.
			const target = relative(root, path).split(sep).join('/').replaceAll('_dot_', '.');
			files.set(target, { path, module: module.id });
		}
	}

	// Sample tests look for English and German texts. For other languages they are listed, not run.
	const adaptTests =
		locales[0] === 'en' && locales.includes('de')
			? []
			: [...files.keys()].filter((path) => /^tests\/e2e\/(?!pages\.).*\.e2e\.ts$/.test(path));
	if (adaptTests.length > 0) {
		const names = adaptTests.map((path) => `'${path.replace('tests/e2e/', '**/')}'`);
		const line = `testIgnore: [${names.join(', ')}],`;
		const text = [
			'// TODO: these samples expect English first and German second. Adapt them, then remove this list.',
			line.length <= 96 ? line : `testIgnore: [\n\t${names.join(',\n\t')}\n],`
		];
		(slots['e2e.options'] ??= []).push({ module: 'locales', text: text.join('\n') });
	}

	const vars = {
		name,
		title: name.split('-').filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(' '),
		// Rust names must not start with a digit.
		cargo: name.replace(/^(?=\d)/, 'app-'),
		crate: name.replace(/^(?=\d)/, 'app-').replaceAll('-', '_'),
		adapter: adapter ?? '',
		baseLocale: locales[0],
		locales: locales.map((locale) => `'${locale}'`).join(', '),
		// Without a server there are no localized addresses to test.
		pageLocales: (selected.has('tauri') ? locales.slice(0, 1) : locales).map((locale) => `'${locale}'`).join(', '),
		pathStrategy: selected.has('tauri') ? "'localStorage', 'preferredLanguage', 'baseLocale'" : "'url', 'cookie', 'baseLocale'",
		supabaseCli: versions.tools.supabase,
		playwright: versions.packages['@playwright/test'],
		bun: versions.tools.bun,
		node: versions.tools.node
	};
	const fill = (text) =>
		text.replace(INLINE, (match, key) => {
			if (!(key in vars)) throw new FactoryError(`Unknown template variable ${match}.`);
			return vars[key];
		});
	const usedSlots = new Set();
	const render = (text) =>
		fill(
			text.replace(SLOT_LINE, (_, indent, slot) => {
				usedSlots.add(slot);
				const lines = (slots[slot] ?? []).flatMap((entry) => entry.text.split('\n'));
				return lines.map((line) => (line ? indent + line : '') + '\n').join('');
			})
		);

	const output = new Map();
	for (const [target, { path }] of files) {
		if (BINARY.test(target)) output.set(target, readFileSync(path));
		else output.set(target, tidy(render(readFileSync(path, 'utf8')), /\.(ts|js|svelte)$/.test(target)));
	}

	// Locales the templates do not ship start as a copy of English and are reported by the CLI.
	const untranslated = [];
	if (selected.has('kit')) {
		for (const locale of locales) {
			const messages = json[`messages/${locale}.json`] ?? json['messages/en.json'];
			if (!json[`messages/${locale}.json`]) untranslated.push(locale);
			json[`messages/${locale}.json`] = messages;
		}
		json['project.inlang/settings.json'].baseLocale = locales[0];
		json['project.inlang/settings.json'].locales = locales;
	}
	for (const [target, content] of Object.entries(json)) {
		const locale = /^messages\/(.+)\.json$/.exec(target)?.[1];
		if (locale && !locales.includes(locale)) continue;
		if (target === 'package.json') {
			content.dependencies = sorted(content.dependencies);
			content.devDependencies = sorted(content.devDependencies);
			if (Object.keys(content.dependencies).length === 0) delete content.dependencies;
			for (const dependency of Object.keys(content.dependencies ?? {})) delete content.devDependencies[dependency];
		}
		output.set(target, `${fill(formatJson(content))}\n`);
	}

	const orphans = Object.keys(slots).filter((slot) => !usedSlots.has(slot));
	if (orphans.length > 0) throw new FactoryError(`Slots without a place in any file: ${orphans.join(', ')}.`);

	const extra = capabilities.filter((id) => !modules.at(-1).capabilities.includes(id));
	const removed = modules.at(-1).capabilities.filter((id) => !capabilities.includes(id));
	const state = { epeios: factoryVersion, name, preset, adapter, capabilities: extra, without: removed, locales };
	output.set(STATE_FILE, `${formatJson(state)}\n`);
	return {
		adaptTests,
		files: new Map([...output].sort(([a], [b]) => (a < b ? -1 : 1))),
		slots,
		capabilities,
		adapter,
		untranslated,
		state
	};
}
