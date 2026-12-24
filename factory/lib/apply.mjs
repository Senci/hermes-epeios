// Writes composed files. A file the user changed is never overwritten: it is reported instead.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FactoryError, STATE_FILE, compose, formatJson, loadModules, mergeJson } from './compose.mjs';
import { inspect, major, readState } from './project.mjs';

const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;

function write(dir, path, content) {
	const target = join(dir, path);
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, content);
}

export function create(dir, options, { dryRun = false } = {}) {
	if (existsSync(dir) && readdirSync(dir).some((entry) => entry !== '.git')) {
		throw new FactoryError(`${dir} is not empty. Use "add" for an existing project.`);
	}
	const result = compose(options);
	if (!dryRun) for (const [path, content] of result.files) write(dir, path, content);
	return { created: [...result.files.keys()], capabilities: result.capabilities, adapter: result.adapter, untranslated: result.untranslated, adaptTests: result.adaptTests };
}

const newLines = (before, after) => {
	const known = new Set(before.split('\n'));
	return after.split('\n').filter((line) => line.trim() && !known.has(line)).join('\n');
};

function addDependencies(currentText, before, after) {
	const current = JSON.parse(currentText);
	const patch = {};
	for (const section of ['scripts', 'dependencies', 'devDependencies']) {
		for (const [key, value] of Object.entries(after[section] ?? {})) {
			if (before[section]?.[key] === value || current.dependencies?.[key] || current.devDependencies?.[key]) continue;
			if (current[section]?.[key] === undefined || current[section][key] === before[section]?.[key]) {
				(patch[section] ??= {})[key] = value;
			}
		}
	}
	return Object.keys(patch).length ? `${formatJson(mergeJson(current, patch))}\n` : currentText;
}

/** Adds capabilities to a project this factory created: compares old and new composition per file. */
function addToOwn(dir, state, ids) {
	const options = { name: state.name, preset: state.preset, adapter: state.adapter ?? undefined, locales: state.locales };
	const before = compose({ ...options, capabilities: state.capabilities, without: state.without });
	const after = compose({
		...options,
		capabilities: [...new Set([...state.capabilities, ...ids])],
		without: state.without.filter((id) => !ids.includes(id))
	});
	const plan = { write: new Map(), manual: [], unchanged: 0 };
	for (const [path, content] of after.files) {
		const target = join(dir, path);
		const old = before.files.get(path);
		if (path === STATE_FILE) plan.write.set(path, content);
		else if (old && same(old, content)) plan.unchanged += 1;
		else if (!existsSync(target)) {
			if (old) plan.manual.push({ path, reason: 'You deleted this file.', lines: newLines(String(old), String(content)) });
			else plan.write.set(path, content);
		} else {
			const current = readFileSync(target);
			if (same(current, content)) plan.unchanged += 1;
			else if (old && same(current, old)) plan.write.set(path, content);
			else if (path === 'package.json') {
				plan.write.set(path, addDependencies(String(current), JSON.parse(String(old)), JSON.parse(String(content))));
			} else plan.manual.push({ path, reason: 'You changed this file.', lines: newLines(String(old ?? current), String(content)) });
		}
	}
	plan.capabilities = after.capabilities;
	return plan;
}

/** Adds capabilities to a foreign SvelteKit 3 project: new files, dependencies, and a manual list. */
function addToForeign(dir, project, ids) {
	const kit = project.versions['@sveltejs/kit'];
	if (!kit) throw new FactoryError('This is not a SvelteKit project.');
	if (major(kit) < 3 || !project.markers.libImport) {
		throw new FactoryError(`Capabilities target SvelteKit 3 with #lib imports (found ${kit}). Modernize first.`);
	}
	const adapter = project.adapter.some((name) => name.endsWith('adapter-static')) ? 'static' : 'node';
	const settings = join(dir, 'project.inlang/settings.json');
	const locales = existsSync(settings) ? JSON.parse(readFileSync(settings, 'utf8')).locales : ['en'];
	const name = 'app';
	const before = compose({ name, preset: 'minimal', adapter, locales });
	const after = compose({ name, preset: 'minimal', adapter, locales, capabilities: ids });
	const plan = { write: new Map(), manual: [], unchanged: 0, capabilities: after.capabilities };
	for (const [path, content] of after.files) {
		const old = before.files.get(path);
		if (path === STATE_FILE || (old && same(old, content))) continue;
		const target = join(dir, path);
		if (path === 'package.json') {
			const current = readFileSync(target, 'utf8');
			plan.write.set(path, addDependencies(current, JSON.parse(String(old)), JSON.parse(String(content))));
		} else if (!old && !existsSync(target)) plan.write.set(path, content);
		else if (existsSync(target) && same(readFileSync(target), content)) plan.unchanged += 1;
		else plan.manual.push({ path, reason: 'Exists in your project; merge these lines by hand.', lines: newLines(String(old ?? ''), String(content)) });
	}
	// Capability files may import base files (UI components, helpers) the project does not have yet.
	const queue = [...plan.write].filter(([path]) => /\.(svelte|ts)$/.test(path)).map(([, content]) => String(content));
	while (queue.length) {
		for (const [, spec] of queue.pop().matchAll(/from\s+['"]#lib\/([^'"]+)['"]/g)) {
			const path = [spec, spec.replace(/\.js$/, '.ts')].map((file) => `src/lib/${file}`).find((file) => after.files.has(file));
			if (!path || plan.write.has(path) || existsSync(join(dir, path))) continue;
			const folder = path.startsWith('src/lib/components/ui/') ? `${dirname(path)}/` : path;
			for (const [file, content] of after.files) {
				if (!file.startsWith(folder) || existsSync(join(dir, file))) continue;
				plan.write.set(file, content);
				queue.push(String(content));
			}
		}
	}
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
	if (!dryRun) for (const [path, content] of plan.write) write(dir, path, content);
	return { written: [...plan.write.keys()], manual: plan.manual, capabilities: plan.capabilities, owned: Boolean(state) };
}
