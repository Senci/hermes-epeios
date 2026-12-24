import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { describeProps } from './props.mjs';

const COMPONENTS = 'src/lib/components/';

/** The component a file belongs to: a folder in ui/, or a file elsewhere. */
const componentId = (path) =>
	path.startsWith('ui/') ? path.split('/')[1] : basename(path, '.svelte');

/** Every component in the modules, with the module that brings it. */
export function findComponents(modules, repository) {
	const found = new Map();
	for (const module of modules) {
		const root = join(module.dir, 'files', COMPONENTS);
		let paths;
		try {
			paths = readdirSync(root, { recursive: true }).map((path) => path.replaceAll('\\', '/'));
		} catch {
			continue;
		}
		const sources = paths.filter((path) => path.endsWith('.svelte')).sort();
		for (const path of sources) {
			// A file that only its neighbour imports is a part of that neighbour.
			const owner = sources.find(
				(other) =>
					other !== path &&
					dirname(other) === dirname(path) &&
					readFileSync(join(root, other), 'utf8').includes(`'./${basename(path)}'`)
			);
			const id = componentId(owner ?? path);
			const component = found.get(id) ?? { id, module: module.id, kind: module.kind, files: [] };
			component.files.push({
				path: COMPONENTS + path,
				source: relative(repository, join(root, path)).replaceAll('\\', '/')
			});
			found.set(id, component);
		}
	}
	for (const { id, files } of found.values()) {
		const main = (file) => (basename(file.path) === `${id}.svelte` ? 0 : 1);
		files.sort((a, b) => main(a) - main(b));
	}
	return [...found.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

function replaceOnce(text, search, replacement) {
	if (text.split(search).length !== 2) throw new Error(`Expected once in app.css: ${search}`);
	return text.replace(search, () => replacement);
}

/** The theme of the templates follows the system. A preview must also be able to ignore it. */
export function previewCss(css) {
	const dark = /@media \(prefers-color-scheme: dark\) \{\n\t:root (\{[^}]*\})\n\}/;
	const block = dark.exec(css)?.[1];
	if (!block) throw new Error('No dark theme found in app.css.');
	let result = css.replace(/@import '\.\/.*;\n/g, '');
	result = replaceOnce(
		result,
		"@import 'tailwindcss';",
		"@import 'tailwindcss' source(none);\n@source './lib';\n@source '../src/explorer';\n@source '../src/routes/preview';"
	);
	result = replaceOnce(
		result,
		'@custom-variant dark (@media (prefers-color-scheme: dark));',
		`@custom-variant dark {
	@media (prefers-color-scheme: dark) {
		&:where(:root:not([data-theme]) *) {
			@slot;
		}
	}
	&:where([data-theme='dark'] *) {
		@slot;
	}
}`
	);
	return result.replace(
		dark,
		() => `@media (prefers-color-scheme: dark) {
	:root:not([data-theme]) ${block}
}
:root[data-theme='dark'] ${block}
:root[data-theme='light'] {
	color-scheme: light;
}
:root[data-theme='dark'] {
	color-scheme: dark;
}`
	);
}

/**
 * The files the components need, as `compose()` writes them into a project. generated/lib has its own package.json,
 * so `#lib` in these files means generated/lib without any alias.
 */
export function composeComponents({ compose, modules, site, repository }) {
	const components = findComponents(modules, repository);
	const from = (kind) => [
		...new Set(components.filter((item) => item.kind === kind).map((item) => item.module))
	];
	const composed = new Map(
		from('presets').flatMap((preset) => [
			...compose({
				name: 'epeios',
				preset,
				adapter: 'node',
				capabilities: from('capabilities')
			}).files
		])
	);

	const files = new Map();
	for (const [path, content] of composed) {
		if (!path.startsWith('src/lib/') || /\.spec\.ts$|\/server\//.test(path)) continue;
		files.set(path.replace('src/', ''), content);
	}
	files.set('app.css', previewCss(composed.get('src/app.css')));
	files.set(
		'lib/package.json',
		JSON.stringify({ type: 'module', imports: { '#lib/*': './*' } }, null, '\t')
	);

	// One Paraglide runtime for the site and the previews, so both always agree on the language.
	const paraglide = relative(
		join(site, 'generated/lib/paraglide'),
		join(site, 'src/lib/paraglide')
	).replaceAll('\\', '/');
	for (const name of ['messages', 'runtime']) {
		files.set(`lib/paraglide/${name}.ts`, `export * from '${paraglide}/${name}.js';\n`);
	}
	for (const locale of ['en', 'de']) {
		const own = JSON.parse(readFileSync(join(site, `messages/${locale}.json`), 'utf8'));
		const all = Object.entries(JSON.parse(composed.get(`messages/${locale}.json`)));
		const missing = Object.fromEntries(all.filter(([key]) => !(key in own)));
		files.set(`messages/${locale}.json`, JSON.stringify(missing, null, '\t'));
	}
	for (const { files: parts } of components) {
		for (const part of parts) part.code = composed.get(part.path);
	}
	return { files, components };
}

export function describeComponents(components, generated) {
	const paths = components.flatMap(({ files }) =>
		files.map(({ path }) => join(generated, path.replace('src/', '')))
	);
	const props = describeProps(paths);
	return components.map((component) => ({
		...component,
		files: component.files.map((file) => ({
			...file,
			...props.get(join(generated, file.path.replace('src/', '')))
		}))
	}));
}

/** What the start page says about the presets. `minimal` is the bare shell, not a scenario. */
export const scenarios = (modules) =>
	modules
		.filter(({ kind, id }) => kind === 'presets' && id !== 'minimal')
		.map(({ id, summary, adapter = null, capabilities }) => ({
			id,
			summary,
			adapter,
			capabilities
		}));
