// Writes composed files. A file the user changed is never overwritten: it is reported instead.
import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FactoryError, STATE_FILE, compose, factoryVersion, formatJson, loadModules, mergeJson, resolveSelection, slug, sorted, versions } from './compose.mjs';
import { diff, isApplied } from './diff.mjs';
import { assertInside, inspect, major, parseJson, printable, readBytes, readJson, readText, sourceFiles } from './project.mjs';

const MESSAGES = /^messages\/[^/]+\.json$/;
const SECTIONS = ['scripts', 'dependencies', 'devDependencies'];

function writeAll(dir, files) {
	for (const [path, content] of files) {
		const target = join(dir, path);
		assertInside(dir, path);
		const crlf = isText(content) && existsSync(target) && readBytes(target).includes('\r\n');
		mkdirSync(dirname(target), { recursive: true });
		// Writing into a hard link would change its other names too, for example in a backup.
		if (lstatSync(target, { throwIfNoEntry: false })?.nlink > 1) rmSync(target);
		writeFileSync(target, crlf ? content.replaceAll('\n', '\r\n') : content);
	}
}

export function create(dir, options, { dryRun = false } = {}) {
	const found = statSync(dir, { throwIfNoEntry: false });
	if (found ? !found.isDirectory() : lstatSync(dir, { throwIfNoEntry: false })) throw new FactoryError(`${dir} is not a directory.`);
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

/** Composed files are text or, for images, a Buffer. */
const isText = (content) => typeof content === 'string';

const same = (a, b) => (isText(a) ? a === b : Buffer.isBuffer(b) && a.equals(b));

/** What the project has at `path`, or undefined. Images come as a Buffer, like composed ones. */
function readOwn(dir, path, asText = true) {
	assertInside(dir, path);
	const target = join(dir, path);
	if (!existsSync(target)) return undefined;
	return asText ? readText(target) : readBytes(target);
}

/** The step from `old` to `content` for a merge by hand. Without `old`, only what `current` lacks: the rest is the user's. */
function mergeLines(current, old, content) {
	if (!isText(content)) return '';
	if (old !== undefined) return diff(old, content);
	return diff(current, content).split('\n').filter((line) => !line.startsWith('-')).join('\n');
}

const isMerged = (current, old, content) => isText(content) && isApplied(current, old ?? '', content);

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
			else if (mine !== value) kept.push(`- "${key}": ${printable(JSON.stringify(mine))}\n+ "${key}": ${JSON.stringify(value)}`);
		}
	}
	if (Object.keys(patch).length === 0) return { text, kept };
	mergeJson(current, patch);
	// The order every package manager writes.
	for (const section of ['dependencies', 'devDependencies']) if (patch[section]) current[section] = sorted(current[section]);
	return { text: `${JSON.stringify(current, null, indentOf(text))}\n`, kept };
}

const indentOf = (text) => /^([ \t]+)"/m.exec(text)?.[1] ?? '\t';

/** Adds missing texts. Texts the user wrote or changed stay. */
function mergeMessages(path, text, texts) {
	const current = parseJson(text, path);
	const missing = Object.entries(texts).filter(([key]) => !(key in current));
	if (missing.length === 0) return text;
	const json = formatJson({ ...current, ...Object.fromEntries(missing) });
	return `${json.replace(/^\t+/gm, (tabs) => indentOf(text).repeat(tabs.length))}\n`;
}

/** The texts of `after` that `before` lacks, and those `isUsed` picks. */
function newTexts(before, after, isUsed = () => false) {
	const known = JSON.parse(before ?? '{}');
	return Object.fromEntries(Object.entries(JSON.parse(after)).filter(([key]) => !(key in known) || isUsed(key)));
}

function planManifest(plan, text, before, after) {
	const merged = mergeManifest(text, before, after);
	if (merged.text !== text) plan.write.set('package.json', merged.text);
	if (merged.kept.length) plan.manual.push({ path: 'package.json', reason: 'You have other scripts with these names.', lines: merged.kept.join('\n') });
}

function projectLocales(dir, fallback) {
	const settings = join(dir, 'project.inlang/settings.json');
	if (!existsSync(settings)) return fallback;
	assertInside(dir, 'project.inlang/settings.json');
	const { baseLocale, locales = [] } = readJson(settings);
	return baseLocale ? [...new Set([baseLocale, ...locales])] : fallback;
}

const packageOf = (specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');

/** Yields `[specifier, names]` for every import. Names are empty for default, namespace and CSS imports. */
function* importsOf(text) {
	for (const [, names, specifier] of text.matchAll(/(?:\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from|\bfrom|\bimport|@import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
		yield [specifier, (names ?? '').split(',').map((name) => name.trim().replace(/^type\s+/, '').replace(/\s+as\s[\s\S]*/, '')).filter(Boolean)];
	}
}

// Each search stops at the next `export`: a file full of them would take quadratic time.
const exportsName = (text, name) => /\bexport\s*\*/.test(text) || new RegExp(`\\bexport\\b(?:(?!\\bexport\\b)[^;=(])*\\b${name}\\b`).test(text);

/** `manifest` as if it had never named these packages, so that a merge adds them. */
function withoutPackages(manifest, names) {
	const copy = structuredClone(manifest);
	for (const section of ['dependencies', 'devDependencies']) for (const name of names) delete copy[section]?.[name];
	return copy;
}

/**
 * New files import from the base, which the project may have changed, or have in an older version. Adds the files it
 * lacks to the plan, reports exports its own files lack, and returns the packages the new files import.
 */
function completeImports(dir, plan, files, { ownerOf = () => undefined, plannable = () => true } = {}) {
	const queue = [...plan.write.keys()];
	const packages = new Set();
	const lacking = new Map();
	for (const path of queue) {
		if (!/\.(svelte|ts|css)$/.test(path)) continue;
		for (const [specifier, names] of importsOf(plan.write.get(path))) {
			if (!specifier.startsWith('#lib/')) {
				if (/^[@a-z]/.test(specifier)) packages.add(packageOf(specifier));
				continue;
			}
			const file = specifier.replace('#lib/', 'src/lib/');
			const source = [file, file.replace(/\.js$/, '.ts')].find((candidate) => files.has(candidate));
			if (!source || plan.write.has(source)) continue;
			const own = existsSync(join(dir, source)) ? source : ownerOf(source);
			if (own) {
				const current = readOwn(dir, own);
				const missing = names.filter((name) => !exportsName(current, name));
				if (missing.length) lacking.set(own, { source, names: new Set([...(lacking.get(own)?.names ?? []), ...missing]) });
				continue;
			}
			const folder = source.startsWith('src/lib/components/ui/') ? `${dirname(source)}/` : source;
			for (const [extra, content] of files) {
				if (!extra.startsWith(folder) || plan.write.has(extra) || existsSync(join(dir, extra)) || !plannable(extra)) continue;
				plan.write.set(extra, content);
				queue.push(extra);
			}
		}
	}
	// What was "missing" before may have come in as an import, with the changes in it. And a file that lacks an export
	// needs more than the step of the capability.
	plan.manual = plan.manual.filter(({ path }) => !plan.write.has(path) && !lacking.has(path));
	for (const [path, { source, names }] of lacking) {
		const reason = `The new files import ${[...names].join(', ')} from it, which it does not export.`;
		plan.manual.push({ path, reason, lines: mergeLines(readOwn(dir, path), undefined, files.get(source)) });
	}
	return [...packages];
}

/** The project as it was without `ids`, so that asking again shows merges that are still open. */
function composeBefore(options, state, ids) {
	const modules = loadModules();
	const inPreset = modules.get(state.preset)?.capabilities ?? [];
	const drop = new Set(ids);
	// What came along with a capability is part of asking for it again.
	for (const id of drop) if (state.capabilities.includes(id)) for (const need of modules.get(id).requires ?? []) drop.add(need);
	let selection = { ...options, capabilities: state.capabilities, without: state.without };
	for (const id of drop) {
		const smaller = {
			...options,
			capabilities: selection.capabilities.filter((other) => other !== id),
			without: inPreset.includes(id) ? [...new Set([...selection.without, id])] : selection.without
		};
		try {
			resolveSelection(smaller);
			selection = smaller;
		} catch (error) {
			// Something else in the project needs it, so it stays.
			if (!(error instanceof FactoryError)) throw error;
		}
	}
	return compose(selection);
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
	const plan = { write: new Map(), manual: [], setup: [], capabilities: after.capabilities, untranslated: after.untranslated };
	const changed =
		state.epeios === factoryVersion
			? 'You changed this file, or Epeios did since the project was created.'
			: `You changed this file, or Epeios did: the project comes from version ${state.epeios}, this is ${factoryVersion}.`;
	// The other files keep the version they were created with.
	after.files.set(STATE_FILE, `${formatJson({ ...after.state, epeios: state.epeios })}\n`);
	for (const [path, content] of after.files) {
		const old = before.files.get(path);
		if (path !== STATE_FILE && old !== undefined && same(old, content)) continue;
		const current = readOwn(dir, path, isText(content));
		if (current === undefined) {
			if (old === undefined) plan.write.set(path, content);
			else plan.manual.push({ path, reason: 'Your project no longer has this file.', lines: mergeLines('', old, content) });
		} else if (same(current, content)) continue;
		else if (path === STATE_FILE || (old !== undefined && same(old, current))) plan.write.set(path, content);
		else if (path === 'package.json') continue; // Merged below, once it is known what the new files import.
		else if (MESSAGES.test(path)) {
			const merged = mergeMessages(path, current, newTexts(old, content));
			if (merged !== current) plan.write.set(path, merged);
		} else if (!isMerged(current, old, content)) {
			plan.manual.push({ path, reason: old === undefined ? 'This file exists with other content.' : changed, lines: mergeLines(current, old, content) });
		}
	}
	// Unused parts of the base may be gone, and an older project never had the newest ones.
	const packages = completeImports(dir, plan, after.files);
	const text = plan.write.get('package.json') ?? readOwn(dir, 'package.json');
	const { dependencies, devDependencies } = JSON.parse(text);
	const absent = packages.filter((name) => !dependencies?.[name] && !devDependencies?.[name]);
	const [old, wanted] = [before, after].map(({ files }) => JSON.parse(files.get('package.json')));
	planManifest(plan, text, withoutPackages(old, absent), wanted);
	return plan;
}

// Files a project may well do without.
const OPTIONAL = /^(README\.md|\.github\/|\.prettierignore|\.dockerignore|eslint\.config\.js|playwright\.config\.ts)/;

const TESTS = [
	[/\.svelte\.spec\.ts$/, 'vitest-browser-svelte'],
	[/\.spec\.ts$/, 'vitest'],
	[/^tests\/e2e\//, '@playwright/test']
];

// How other package managers say `bun run` and `bunx`.
const RUNNERS = { npm: ['npm run', 'npx --yes'], pnpm: ['pnpm run', 'pnpm dlx'], yarn: ['yarn run', 'yarn dlx'] };

function forPackageManager(name, text) {
	const [run, execute] = RUNNERS[name] ?? ['bun run', 'bunx'];
	return text.replace(/\bbun run\b/g, run).replace(/\bbunx\b/g, execute);
}

/**
 * Two files with the same role cannot both exist: `(app)/login/+page.svelte` and `login/+page.js` serve one address,
 * `env.js` takes the place of `env.ts`.
 */
function roleOf(path) {
	const route = /^src\/routes\/(.*?)\+(page|server|layout|error)([^/]*)$/.exec(path);
	if (route) {
		const [, folder, kind, rest] = route;
		if (kind === 'layout' || kind === 'error') return `${folder}+${kind}${rest.replace(/@[^.]*/, '').replace(/\.ts$/, '.js')}`;
		// Groups are not part of the address, and the name of a parameter does not matter.
		return `${folder.replace(/(?<=^|\/)\([^/]*\)\//g, '').replace(/\[(\.\.\.)?\w+/g, '[$1')}+${kind}`;
	}
	return path.replace(/^src\/service-worker(\/index)?\.[jt]s$/, 'service-worker').replace(/\.ts$/, '.js');
}

/** Adds capabilities to a foreign SvelteKit 3 project: new files, what they import, and a manual list. */
function addToForeign(dir, project, ids) {
	const kit = project.versions['@sveltejs/kit'];
	if (!kit) throw new FactoryError('This is not a SvelteKit project.');
	if (major(kit) < 3) throw new FactoryError(`Capabilities need SvelteKit 3 (found ${kit}). Modernize first.`);
	if (!project.markers.libImport) {
		throw new FactoryError('Capabilities import from #lib. Add "imports": { "#lib/*": "./src/lib/*" } to package.json first.');
	}
	const adapter = project.adapter.some((name) => name.endsWith('adapter-static')) ? 'static' : 'node';
	const options = { name: slug(project.name).slice(0, 63).replace(/-$/, '') || 'app', preset: 'minimal', adapter, locales: projectLocales(dir, ['en']) };
	const before = compose(options);
	const after = compose({ ...options, capabilities: ids });
	const text = readText(join(dir, 'package.json'));
	const manifest = JSON.parse(text);
	const installed = { ...manifest.dependencies, ...manifest.devDependencies };
	const plan = { write: new Map(), manual: [], setup: [], capabilities: after.capabilities, untranslated: [] };
	const existing = [...sourceFiles(dir)];
	const roles = new Map(existing.map((path) => [roleOf(path), path]));
	// Files of an earlier `add` are no obstacle.
	for (const path of existing) {
		const content = after.files.get(path);
		if (content !== undefined && same(content, readOwn(dir, path, isText(content)))) roles.delete(roleOf(path));
	}

	const skippedTests = new Set();
	const plannable = (path) => {
		const needs = TESTS.find(([pattern]) => pattern.test(path))?.[1];
		if (!needs || installed[needs]) return true;
		skippedTests.add(needs);
		return false;
	};
	const merge = (path, old, content) => {
		const current = readOwn(dir, path, isText(content));
		if (!same(current, content) && !isMerged(current, old, content)) plan.manual.push({ path, reason: 'Your project has its own version.', lines: mergeLines(current, old, content) });
	};
	for (const [path, content] of after.files) {
		const old = before.files.get(path);
		if (path === STATE_FILE || path === 'package.json' || MESSAGES.test(path) || (old !== undefined && same(old, content)) || !plannable(path)) continue;
		const role = roleOf(path);
		const asset = role.endsWith('/+server') && `static/${role.slice(0, -'/+server'.length)}`;
		const rival = roles.get(role) ?? (asset && existsSync(join(dir, asset)) ? asset : undefined);
		if (existsSync(join(dir, path))) merge(path, old, content);
		else if (rival && /\+(page|server)$/.test(role)) plan.manual.push({ path, reason: `Not written: ${rival} already serves this address.`, lines: '' });
		else if (rival) merge(rival, old, content);
		else if (OPTIONAL.test(path)) continue;
		else if (old !== undefined) plan.manual.push({ path, reason: 'Your project has no such file. The capability needs these changes in it.', lines: mergeLines('', old, content) });
		else plan.write.set(path, content);
	}

	const ownerOf = (path) => roles.get(roleOf(path));
	const absent = completeImports(dir, plan, after.files, { ownerOf, plannable }).filter((name) => !installed[name]);

	const manager = packageManagerOf(project);
	const [old, wanted] = [before, after].map(({ files }) => JSON.parse(forPackageManager(manager, files.get('package.json'))));
	planManifest(plan, text, withoutPackages(old, absent), wanted);

	const written = [...plan.write].filter(([path]) => path !== 'package.json').map(([, content]) => String(content)).join('\n');
	const isUsed = (key) => new RegExp(`\\bm\\.${key}\\b`).test(written);
	const paraglide = Boolean(installed['@inlang/paraglide-js']);
	for (const locale of options.locales) {
		const path = `messages/${locale}.json`;
		const texts = newTexts(before.files.get(path), after.files.get(path), isUsed);
		if (Object.keys(texts).length === 0) continue;
		const current = readOwn(dir, path);
		if (current === undefined) {
			if (!paraglide) plan.setup.push(`The new files take their texts from Paraglide, which this project does not use. Run "bunx sv@${versions.tools.sv} add paraglide" and add the texts, or replace the m.*() calls with your own.`);
			plan.setup.push(`Texts${paraglide ? ` for "${locale}", which has no ${path}` : ''}: ${JSON.stringify(texts)}`);
			continue;
		}
		const merged = mergeMessages(path, current, texts);
		if (merged === current) continue;
		plan.write.set(path, merged);
		if (after.untranslated.includes(locale)) plan.untranslated.push(locale);
	}
	if (/\bclass(?:Name)?=/.test(written) && !installed.tailwindcss) {
		plan.setup.push(`The components are styled with Tailwind CSS 4, which this project does not use. Run "bunx sv@${versions.tools.sv} add tailwindcss".`);
	}
	const styles = existing.filter((path) => path.endsWith('.css')).map((path) => readText(join(dir, path))).join('\n');
	const usesTokens = /--chart-\d|\b(?:bg|text|border)-(?:muted|card|primary|destructive|foreground|background)\b/.test(written);
	if (usesTokens && !(styles.includes('--muted-foreground') && styles.includes('--chart-1'))) {
		plan.setup.push(`The components use the shadcn-svelte theme colours, including --chart-1 to --chart-5. Add them with "bunx shadcn-svelte@${versions.tools['shadcn-svelte']} init", or define them in your CSS.`);
	}
	for (const name of skippedTests) plan.setup.push(`Tests that need ${name} were left out, because it is not installed.`);
	plan.setup = plan.setup.map((step) => forPackageManager(manager, step));
	return plan;
}

// Printed as a command to run, so only known names.
const packageManagerOf = (project) => /^(?:npm|pnpm|yarn|bun)(?=@|$)/.exec(project.packageManager)?.[0] ?? 'bun';

export function add(dir, ids, { dryRun = false } = {}) {
	const known = [...loadModules().values()].filter(({ kind }) => kind === 'capabilities').map(({ id }) => id);
	for (const id of ids) {
		if (!known.includes(id)) throw new FactoryError(`Unknown capability "${id}". Known: ${known.join(', ')}.`);
	}
	const project = inspect(dir);
	if (!project.exists) throw new FactoryError(`No package.json in ${dir}.`);
	const plan = project.epeios ? addToOwn(dir, project.epeios, ids) : addToForeign(dir, project, ids);
	for (const path of plan.write.keys()) assertInside(dir, path);
	if (!dryRun) writeAll(dir, plan.write);
	return {
		written: [...plan.write.keys()],
		manual: plan.manual,
		setup: plan.setup,
		capabilities: plan.capabilities,
		untranslated: plan.untranslated,
		owned: Boolean(project.epeios),
		packageManager: packageManagerOf(project)
	};
}
