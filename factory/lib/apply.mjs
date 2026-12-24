// Writes composed files. A file the user changed is never overwritten: it is reported instead.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { FactoryError, STATE_FILE, compose, formatJson, loadModules, mergeJson } from './compose.mjs';
import { diff, isApplied } from './diff.mjs';
import { inspect, major, readState, sourceFiles } from './project.mjs';

const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const MESSAGES = /^messages\/[^/]+\.json$/;
const SECTIONS = ['scripts', 'dependencies', 'devDependencies'];

/** A symlink in the project may lead elsewhere. Nothing outside the project is ever written. */
function assertInside(root, dir, path) {
	let probe = join(dir, path);
	while (!lstatSync(probe, { throwIfNoEntry: false })) probe = dirname(probe);
	const real = existsSync(probe) ? realpathSync(probe) : '';
	if (real !== root && !real.startsWith(root + sep)) {
		throw new FactoryError(`${path} leaves the project through a symbolic link. Nothing was written.`);
	}
}

function writeAll(dir, files) {
	const root = realpathSync(dir);
	for (const path of files.keys()) assertInside(root, dir, path);
	for (const [path, content] of files) {
		const target = join(dir, path);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, content);
	}
}

export function create(dir, options, { dryRun = false } = {}) {
	const found = lstatSync(dir, { throwIfNoEntry: false });
	if (found && !(existsSync(dir) && realpathSync(dir) && lstatSync(realpathSync(dir)).isDirectory())) {
		throw new FactoryError(`${dir} is not a directory.`);
	}
	if (found && readdirSync(dir).some((entry) => entry !== '.git')) {
		throw new FactoryError(`${dir} is not empty. Use "add" for an existing project.`);
	}
	const { files, capabilities, adapter, untranslated, adaptTests } = compose(options);
	if (!dryRun) {
		mkdirSync(dir, { recursive: true });
		writeAll(dir, files);
	}
	return { created: [...files.keys()], capabilities, adapter, untranslated, adaptTests };
}

/** Writes JSON with the indentation the file already has. */
function printJson(value, original) {
	const indent = /^([ \t]+)"/m.exec(original)?.[1] ?? '\t';
	return `${formatJson(value).replace(/^\t+/gm, (tabs) => indent.repeat(tabs.length))}\n`;
}

/** Adds scripts and packages. What the user chose differently stays, and comes back as `kept`. */
function mergeManifest(text, before, after) {
	const current = JSON.parse(text);
	const patch = {};
	const kept = [];
	for (const section of SECTIONS) {
		for (const [key, value] of Object.entries(after[section] ?? {})) {
			if (before[section]?.[key] === value) continue;
			if (section !== 'scripts' && (current.dependencies?.[key] || current.devDependencies?.[key])) continue;
			const mine = current[section]?.[key];
			if (mine === undefined || mine === before[section]?.[key]) (patch[section] ??= {})[key] = value;
			else if (mine !== value) kept.push(`- "${key}": ${JSON.stringify(mine)}\n+ "${key}": ${JSON.stringify(value)}`);
		}
	}
	return { text: Object.keys(patch).length ? printJson(mergeJson(current, patch), text) : text, kept };
}

/** Adds missing texts. Texts the user wrote or changed stay. */
function mergeMessages(text, after) {
	const current = JSON.parse(text);
	const missing = Object.entries(JSON.parse(after)).filter(([key]) => !(key in current));
	return missing.length ? printJson({ ...current, ...Object.fromEntries(missing) }, text) : text;
}

function planJson(plan, dir, path, old, content) {
	const text = readFileSync(join(dir, path), 'utf8');
	let next;
	if (path === 'package.json') {
		const merged = mergeManifest(text, old ? JSON.parse(String(old)) : {}, JSON.parse(String(content)));
		if (merged.kept.length) plan.manual.push({ path, reason: 'You changed these scripts.', lines: merged.kept.join('\n') });
		next = merged.text;
	} else next = mergeMessages(text, String(content));
	if (next !== text) plan.write.set(path, next);
}

function projectLocales(dir, fallback) {
	const settings = join(dir, 'project.inlang/settings.json');
	if (!existsSync(settings)) return fallback;
	const { baseLocale, locales = [] } = JSON.parse(readFileSync(settings, 'utf8'));
	return baseLocale ? [baseLocale, ...locales.filter((locale) => locale !== baseLocale)] : fallback;
}

/** The project as it was without `ids`, so that asking again shows merges that are still open. */
function composeBefore(options, state, ids) {
	const inPreset = loadModules().get(state.preset)?.capabilities ?? [];
	try {
		return compose({
			...options,
			capabilities: state.capabilities.filter((id) => !ids.includes(id)),
			without: [...new Set([...state.without, ...ids.filter((id) => inPreset.includes(id))])]
		});
	} catch {
		// Something else in the project needs one of them.
		return compose({ ...options, capabilities: state.capabilities, without: state.without });
	}
}

/** Adds capabilities to a project this factory created: compares old and new composition per file. */
function addToOwn(dir, state, ids) {
	const options = { name: state.name, preset: state.preset, adapter: state.adapter ?? undefined, locales: projectLocales(dir, state.locales) };
	const before = composeBefore(options, state, ids);
	const after = compose({
		...options,
		capabilities: [...new Set([...state.capabilities, ...ids])],
		without: state.without.filter((id) => !ids.includes(id))
	});
	const plan = { write: new Map(), manual: [], capabilities: after.capabilities, untranslated: after.untranslated };
	for (const [path, content] of after.files) {
		const target = join(dir, path);
		const old = before.files.get(path);
		if (path === STATE_FILE) {
			if (!same(readFileSync(target), content)) plan.write.set(path, content);
			continue;
		}
		if (old && same(old, content)) continue;
		if (!existsSync(target)) {
			if (old) plan.manual.push({ path, reason: 'You deleted this file.', lines: diff(String(old), String(content)) });
			else plan.write.set(path, content);
			continue;
		}
		const current = readFileSync(target);
		if (same(current, content)) continue;
		if (old && same(current, old)) plan.write.set(path, content);
		else if (path === 'package.json' || MESSAGES.test(path)) planJson(plan, dir, path, old, content);
		else if (!old) plan.manual.push({ path, reason: 'This file exists with other content.', lines: diff(String(current), String(content)) });
		else if (!isApplied(String(current), String(old), String(content))) {
			plan.manual.push({ path, reason: 'You changed this file.', lines: diff(String(old), String(content)) });
		}
	}
	return plan;
}

// Files a project may well do without. Texts are reported separately.
const OPTIONAL = /^(README\.md|\.github\/|\.prettierignore|\.dockerignore|eslint\.config\.js|playwright\.config\.ts|messages\/)/;

const TESTS = [
	[/\.svelte\.spec\.ts$/, 'vitest-browser-svelte'],
	[/\.spec\.ts$/, 'vitest'],
	[/^tests\/e2e\//, '@playwright/test']
];

const packageOf = (specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');

function* importsOf(text) {
	for (const [, specifier] of text.matchAll(/(?:\bfrom|\bimport|@import)\s*\(?\s*['"]([^'"]+)['"]/g)) yield specifier;
}

/** `src/routes/(app)/login/+page.svelte` and `src/routes/login/+page.js` serve the same address. */
function routeKey(path) {
	const match = /^src\/routes\/(.*?)(\+(?:page|server|layout|error)[^/]*?)\.(svelte|[jt]s)$/.exec(path);
	if (!match) return null;
	const [, folder, file, type] = match;
	const isAddress = file.startsWith('+page') || file === '+server';
	return `${isAddress ? folder.replace(/\([^/]*\)\//g, '') : folder}${file}${type === 'svelte' ? '.svelte' : ''}`;
}

/** Adds capabilities to a foreign SvelteKit 3 project: new files, what they import, and a manual list. */
function addToForeign(dir, project, ids) {
	const kit = project.versions['@sveltejs/kit'];
	if (!kit) throw new FactoryError('This is not a SvelteKit project.');
	if (major(kit) < 3 || !project.markers.libImport) {
		throw new FactoryError(`Capabilities target SvelteKit 3 with #lib imports (found ${kit}). Modernize first.`);
	}
	const adapter = project.adapter.some((name) => name.endsWith('adapter-static')) ? 'static' : 'node';
	const options = { name: 'app', preset: 'minimal', adapter, locales: projectLocales(dir, ['en']) };
	const before = compose(options);
	const after = compose({ ...options, capabilities: ids });
	const text = readFileSync(join(dir, 'package.json'), 'utf8');
	const manifest = JSON.parse(text);
	const installed = { ...manifest.dependencies, ...manifest.devDependencies };
	const plan = { write: new Map(), manual: [], setup: [], capabilities: after.capabilities, untranslated: [] };
	const existing = [...sourceFiles(dir)];
	const routes = new Map(existing.map((path) => [routeKey(path), path]));

	const skippedTests = new Set();
	const plannable = (path) => {
		const needs = TESTS.find(([pattern]) => pattern.test(path))?.[1];
		if (!needs || installed[needs]) return true;
		skippedTests.add(needs);
		return false;
	};
	for (const [path, content] of after.files) {
		const old = before.files.get(path);
		if (path === STATE_FILE || path === 'package.json' || (old && same(old, content)) || !plannable(path)) continue;
		const target = join(dir, path);
		if (!existsSync(target) && OPTIONAL.test(path)) continue;
		const rival = routes.get(routeKey(path) ?? '');
		if (existsSync(target)) {
			const current = readFileSync(target);
			if (same(current, content)) continue;
			if (MESSAGES.test(path)) planJson(plan, dir, path, old, content);
			else if (!old || !isApplied(String(current), String(old), String(content))) {
				plan.manual.push({ path, reason: 'Your project has its own version.', lines: diff(String(old ?? current), String(content)) });
			}
		} else if (rival) {
			plan.manual.push({ path, reason: `Not written: ${rival} already serves this address.`, lines: '' });
		} else if (old) {
			plan.manual.push({ path, reason: 'Your project has no such file. The capability needs these changes in it.', lines: diff(String(old), String(content)) });
		} else plan.write.set(path, content);
	}

	// Capability files may import base files (UI components, helpers) the project does not have yet.
	const queue = [...plan.write.keys()];
	const packages = new Set();
	for (const path of queue) {
		if (!/\.(svelte|ts|css)$/.test(path)) continue;
		for (const specifier of importsOf(String(plan.write.get(path)))) {
			if (!specifier.startsWith('#lib/')) {
				if (/^[@a-z]/.test(specifier)) packages.add(packageOf(specifier));
				continue;
			}
			const file = specifier.replace('#lib/', 'src/lib/');
			const source = [file, file.replace(/\.js$/, '.ts')].find((candidate) => after.files.has(candidate));
			if (!source || existsSync(join(dir, source))) continue;
			const folder = source.startsWith('src/lib/components/ui/') ? `${dirname(source)}/` : source;
			for (const [extra, content] of after.files) {
				if (!extra.startsWith(folder) || plan.write.has(extra) || existsSync(join(dir, extra)) || !plannable(extra)) continue;
				plan.write.set(extra, content);
				queue.push(extra);
			}
		}
	}

	const old = JSON.parse(String(before.files.get('package.json')));
	const wanted = JSON.parse(String(after.files.get('package.json')));
	for (const section of ['dependencies', 'devDependencies']) {
		for (const name of packages) if (!installed[name]) delete old[section]?.[name];
	}
	const merged = mergeManifest(text, old, wanted);
	if (merged.text !== text) plan.write.set('package.json', merged.text);
	if (merged.kept.length) plan.manual.push({ path: 'package.json', reason: 'You have other scripts with these names.', lines: merged.kept.join('\n') });

	const written = [...plan.write.values()].map(String).join('\n');
	if (written.includes('#lib/paraglide/') && !installed['@inlang/paraglide-js']) {
		plan.setup.push('The new files take their texts from Paraglide, which this project does not use. Run "bunx sv add paraglide" and add the texts, or replace the m.*() calls with your own.');
		const texts = JSON.parse(String(after.files.get(`messages/${options.locales[0]}.json`)));
		const known = JSON.parse(String(before.files.get(`messages/${options.locales[0]}.json`)));
		plan.setup.push(`Texts: ${JSON.stringify(Object.fromEntries(Object.entries(texts).filter(([key]) => !(key in known) || written.includes(`m.${key}(`))))}`);
	}
	const styles = existing.filter((path) => path.endsWith('.css')).map((path) => readFileSync(join(dir, path), 'utf8')).join('\n');
	const tokens = [...new Set(written.match(/--chart-\d|\b(?:bg|text|border)-(?:muted|card|primary|destructive|foreground|background)\b/g) ?? [])];
	if (tokens.length && !(styles.includes('--muted-foreground') && styles.includes('--chart-1'))) {
		plan.setup.push('The components use the shadcn-svelte theme colours, including --chart-1 to --chart-5. Add them with "bunx shadcn-svelte init", or define them in your CSS.');
	}
	for (const name of skippedTests) plan.setup.push(`Tests that need ${name} were left out, because it is not installed.`);
	return plan;
}

export function add(dir, ids, { dryRun = false } = {}) {
	const known = loadModules();
	for (const id of ids) {
		if (known.get(id)?.kind !== 'capabilities') throw new FactoryError(`Unknown capability "${id}".`);
	}
	const project = inspect(dir);
	if (!project.exists) throw new FactoryError(`No package.json in ${dir}.`);
	const state = readState(dir);
	const plan = state ? addToOwn(dir, state, ids) : addToForeign(dir, project, ids);
	if (!dryRun) writeAll(dir, plan.write);
	return {
		written: [...plan.write.keys()],
		manual: plan.manual,
		setup: plan.setup ?? [],
		capabilities: plan.capabilities,
		untranslated: ids.length ? plan.untranslated : [],
		owned: Boolean(state),
		packageManager: project.packageManager?.split('@')[0] ?? 'bun'
	};
}
