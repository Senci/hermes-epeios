// Static checks that svelte-check, ESLint and axe do not make. Findings are leads, not verdicts.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { FactoryError } from './compose.mjs';
import { inspect, major, readText, sourceFiles } from './project.mjs';

const SVELTE = /\.svelte$/;
const CODE = /\.(svelte|[cm]?[jt]s)$/;
const SERVER = /(\.server\.[jt]s|\.remote\.[jt]s|\+server\.[jt]s|\/server\/.*\.[jt]s)$/;
const SQL = /(^|\/)supabase\/(migrations|schemas)\/.*\.sql$/;
// A folder below src/routes is an address, whatever its name.
const TEST = /^(?!.*\bsrc\/routes\/)(.*\/)?(tests?|e2e)\/|\.(spec|test|e2e)\./;

// [id, severity, topic, file filter, pattern, message]
export const RULES = [
	['secret-in-public-env', 'error', 'security', /(^|\/)(\.env\.example|src\/env\.[jt]s)$/, /PUBLIC_\w{0,80}(?:SECRET|SERVICE_ROLE|PRIVATE)|\b(?=\w*(?:SECRET|SERVICE_ROLE|PRIVATE))\w+\s*:\s*\{[^{}]*\bpublic\s*:\s*true/, 'A secret-looking variable is public, so it reaches the browser.'],
	['raw-html', 'warn', 'security', SVELTE, /\{@html\s/, 'Rendered as raw HTML. Confirm the value can never contain user or model input.'],
	['get-session-on-server', 'error', 'security', SERVER, /\.auth\s*\.getSession\((?![\s\S]{0,400}?\.auth\s*\.get(?:User|Claims)\()/, 'getSession() does not verify the token. Use getClaims() to decide who the user is.'],
	['service-role-key', 'warn', 'security', CODE, /SERVICE_ROLE|SUPABASE_SECRET_KEY/, 'This key bypasses row level security. Keep it in $lib/server and check authorization by hand.'],
	['csrf-disabled', 'error', 'security', CODE, /checkOrigin\s*:\s*false|trustedOrigins\s*:\s*\[(?:(?!trustedOrigins)[^\]])*['"]\*['"]/, 'CSRF protection is switched off.'],
	['unsafe-eval', 'error', 'security', /\.(svelte|[cm]?[jt]s|html|json)$/, /['"]unsafe-eval['"]/, 'The CSP allows eval.'],
	['unvalidated-redirect', 'warn', 'security', CODE, /redirect\(\s*30\d\s*,\s{0,20}[^'"`()\n]*searchParams|(?:const|let)\s+(\w+)\s*=\s*(?:event\.)?url\.searchParams\.get\([^)]{0,200}\)[^\n]{0,1000}(?:\n.{0,1000}){0,8}?redirect\(\s*30\d\s*,\s*\1\b/, 'Redirects to a request parameter. Accept same-origin paths only.'],
	['security-definer', 'warn', 'security', SQL, /create\s+(?:or\s+replace\s+)?function(?:(?!\$\w*\$|create\s+(?:or\s+replace\s+)?function)[\s\S])*(\$\w*\$)[\s\S]*?\1[^;]*(?:;|$)/i, 'SECURITY DEFINER without a fixed search_path.'],
	['policy-using-true', 'warn', 'security', SQL, /(?:using|with\s+check)\s*\(\s*true\s*\)/i, 'This policy lets every row through. Confirm that everyone it names may read or write all of them.'],
	['positive-tabindex', 'error', 'accessibility', SVELTE, /tabindex=["{]*[1-9]/, 'A positive tabindex overrides the natural focus order.'],
	['outline-none', 'warn', 'accessibility', SVELTE, /class="(?<!tabindex="-1"[^<>]{0,1000}class=")(?![^"]*\bfocus(?:-visible|-within)?:(?:ring|border|shadow|bg|underline|outline-(?!none|hidden)))[^"]*\boutline-none\b(?![^<>]{0,1000}tabindex="-1")/, 'The focus outline is removed without a focus-visible replacement.'],
	['zoom-blocked', 'error', 'accessibility', /\.(html|svelte)$/, /maximum-scale=1(?:\.0+)?(?![\d.])|user-scalable=(?:no|0)/, 'Zooming is blocked for people with low vision.'],
	['legacy-export-let', 'warn', 'modernization', SVELTE, /^[ \t]*export let /m, 'Svelte 4 props. Use $props().'],
	['legacy-reactive', 'warn', 'modernization', SVELTE, /^[ \t]*\$:\s/m, 'Svelte 4 reactive statement. Use $derived, or $effect for side effects.'],
	['legacy-events', 'warn', 'modernization', SVELTE, /\son:[a-zA-Z][\w:-]*(?=[\s=|/>])/, 'Svelte 4 event directive. Use onclick and friends.'],
	['legacy-slot', 'warn', 'modernization', SVELTE, /<slot[\s/>]/, 'Slots are legacy. Use snippets and {@render}.'],
	['kit2-lib-alias', 'warn', 'modernization', CODE, /['"]\$lib(?=[/'"])/, 'SvelteKit 3 replaces $lib with #lib subpath imports.'],
	['kit2-app-stores', 'error', 'modernization', CODE, /['"]\$app\/stores['"]/, '$app/stores was removed in SvelteKit 3. Use $app/state.'],
	['kit2-environment', 'warn', 'modernization', CODE, /['"](\$app\/environment|\$env\/[a-z/]+)['"]/, 'Deprecated in SvelteKit 3. Use $app/env and src/env.ts.'],
	['kit2-service-worker', 'error', 'modernization', CODE, /['"]\$service-worker['"]/, '$service-worker was removed in SvelteKit 3.'],
	['state-from-effect', 'warn', 'quality', SVELTE, /\$effect\(\(\)\s*=>\s*\{\s*\w+\s*=[^=][^;{}]*(?:;\s*)?\}\)/, 'State assigned inside $effect. This is usually a $derived.']
];

export const TOPICS = [...new Set(RULES.map(([, , topic]) => topic)), 'reproducibility'];

// Some patterns take quadratic time. Files this large are generated or minified.
const MAX_BYTES = 256 * 1024;

const blank = (text) => text.replace(/[^\n]/g, ' ');

/** Applies `before` up to the last `end` and `after` behind it, so that no comment is searched for an end that never comes. */
function blankUntil(end, text, before, after) {
	const split = text.lastIndexOf(end) === -1 ? 0 : text.lastIndexOf(end) + end.length;
	const rest = text.slice(split);
	return text.slice(0, split).replace(before, blank) + (after ? rest.replace(after, blank) : rest);
}

/** Blanks comments but keeps every line in place. Only comments after white space: `//` also occurs in URLs. */
function withoutComments(file, text) {
	if (file.endsWith('.sql')) return blankUntil('*/', text, /--.*|\/\*[\s\S]*?\*\//g, /--.*/g);
	if (file.endsWith('.env.example')) return text.replace(/^[ \t]*#.*/gm, blank);
	if (!/\.(svelte|[cm]?[jt]s|html)$/.test(file)) return text;
	const markup = blankUntil('-->', text, /<!--[\s\S]*?-->/g);
	return blankUntil('*/', markup, /(?<=^|\s)(?:\/\*[\s\S]*?\*\/|\/\/.*)/gm, /(?<=^|\s)\/\/.*/gm);
}

/** Returns a function from offset to line number. */
function lineIndex(text) {
	const starts = [0];
	for (let at = text.indexOf('\n'); at !== -1; at = text.indexOf('\n', at + 1)) starts.push(at + 1);
	return (offset) => {
		let low = 0;
		let high = starts.length;
		while (high - low > 1) {
			const middle = (low + high) >> 1;
			if (starts[middle] <= offset) low = middle;
			else high = middle;
		}
		return low + 1;
	};
}

const TABLE = String.raw`(?:"?(\w+)"?\s*\.\s*)?"?(\w+)"?`;
const STATEMENTS = new RegExp(
	[
		String.raw`(create)\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?${TABLE}`,
		String.raw`alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${TABLE}\s+(enable|disable)\s+row\s+level\s+security`,
		String.raw`(drop)\s+table\s+(?:if\s+exists\s+)?${TABLE}`
	].join('|'),
	'gi'
);

/** Follows tables of the `public` schema through the migrations, which run in the order of their names. */
function followTables(tables, file, text, lineOf) {
	const project = file.split('supabase/')[0];
	for (const match of text.matchAll(STATEMENTS)) {
		const [, create, schema1, name1, schema2, name2, change, drop, schema3, name3] = match;
		const schema = (schema1 ?? schema2 ?? schema3 ?? 'public').toLowerCase();
		const name = (name1 ?? name2 ?? name3).toLowerCase();
		const key = `${project}:${name}`;
		if (schema !== 'public') continue;
		// `create table if not exists` changes nothing the second time.
		if (create) tables.has(key) || tables.set(key, { name, file, line: lineOf(match.index), secured: false });
		else if (drop) tables.delete(key);
		else if (tables.has(key)) tables.get(key).secured = change.toLowerCase() === 'enable';
	}
}

export function audit(dir) {
	const project = inspect(dir);
	const findings = [];
	const add = (id, severity, topic, file, line, message) => findings.push({ id, severity, topic, file, line, message });
	if (!project.exists) throw new FactoryError(`No package.json in ${dir}.`);

	const tables = new Map();
	for (const file of sourceFiles(dir)) {
		if (statSync(join(dir, file)).size > MAX_BYTES) {
			add('file-too-large', 'warn', 'quality', file, 1, 'Larger than 256 KB, so it was not scanned.');
			continue;
		}
		const text = withoutComments(file, readText(join(dir, file)));
		const lineOf = lineIndex(text);
		for (const [id, severity, topic, filter, pattern, message] of RULES) {
			if (!filter.test(file) || (topic === 'security' && TEST.test(file))) continue;
			for (const match of text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
				if (id === 'security-definer' && !(/security\s+definer/i.test(match[0]) && !/set\s+search_path/i.test(match[0]))) continue;
				const offset = match.index + (match[0].length - match[0].trimStart().length);
				add(id, severity, topic, file, lineOf(offset), message);
			}
		}
		if (SQL.test(file)) followTables(tables, file, text, lineOf);
	}
	for (const { name, file, line, secured } of tables.values()) {
		if (!secured) add('rls-missing', 'error', 'security', file, line, `public.${name} has no row level security.`);
	}

	const { versions, markers, lockfiles, scripts } = project;
	const root = (id, severity, topic, message) => add(id, severity, topic, 'package.json', 1, message);
	if (versions.svelte && major(versions.svelte) < 5) root('svelte-version', 'error', 'modernization', `Svelte ${versions.svelte}: runes need Svelte 5.`);
	if (versions['@sveltejs/kit'] && major(versions['@sveltejs/kit']) < 3) root('kit-version', 'warn', 'modernization', `SvelteKit ${versions['@sveltejs/kit']}: version 3 is current.`);
	if (markers.svelteConfig && major(versions['@sveltejs/kit']) >= 3) root('svelte-config', 'error', 'modernization', 'svelte.config.js stops the build in SvelteKit 3. Move it into vite.config.ts.');
	if (versions.tailwindcss && major(versions.tailwindcss) < 4) root('tailwind-version', 'warn', 'modernization', `Tailwind CSS ${versions.tailwindcss}: version 4 is current.`);
	if (lockfiles.length === 0) root('no-lockfile', 'error', 'reproducibility', 'No lockfile. Install once and commit it.');
	if (lockfiles.length > 1) root('several-lockfiles', 'error', 'reproducibility', `Several lockfiles: ${lockfiles.join(', ')}. Keep one.`);
	for (const script of ['check', 'lint', 'test']) {
		if (!scripts[script]) root(`no-${script}-script`, 'warn', 'quality', `No "${script}" script.`);
	}
	findings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
	return findings;
}
