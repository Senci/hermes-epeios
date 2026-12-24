// Static checks that svelte-check, ESLint and axe do not make. Findings are leads, not verdicts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inspect, major, sourceFiles } from './project.mjs';

const SVELTE = /\.svelte$/;
const CODE = /\.(svelte|[cm]?[jt]s)$/;
const SQL = /^supabase\/(migrations|schemas)\/.*\.sql$/;
const TEST = /(^|\/)(tests?|e2e)\/|\.(spec|test|e2e)\./;

// [id, severity, topic, file filter, pattern, message]
export const RULES = [
	['secret-in-public-env', 'error', 'security', /(^|\/)(\.env[^/]*|src\/env\.[jt]s)$/, /PUBLIC_\w*(SECRET|SERVICE_ROLE|PRIVATE)\w*/, 'A secret-looking variable has a PUBLIC_ name, so it reaches the browser.'],
	['raw-html', 'warn', 'security', SVELTE, /\{@html\s/, 'Rendered as raw HTML. Confirm the value can never contain user or model input.'],
	['get-session-on-server', 'error', 'security', CODE, /\.auth\.getSession\(/, 'getSession() does not verify the token. Use getClaims() to decide who the user is.'],
	['service-role-key', 'warn', 'security', CODE, /SERVICE_ROLE|SUPABASE_SECRET_KEY/, 'This key bypasses row level security. Keep it in $lib/server and check authorization by hand.'],
	['csrf-disabled', 'error', 'security', CODE, /checkOrigin\s*:\s*false|trustedOrigins\s*:\s*\[\s*['"]\*['"]/, 'CSRF protection is switched off.'],
	['unsafe-eval', 'error', 'security', CODE, /['"]unsafe-eval['"]/, 'The CSP allows eval.'],
	['unvalidated-redirect', 'warn', 'security', CODE, /redirect\(\s*30\d\s*,\s*[^'"`)\n]*searchParams/, 'Redirects to a request parameter. Accept same-origin paths only.'],
	['security-definer', 'warn', 'security', SQL, /security\s+definer(?![\s\S]{0,400}set\s+search_path)/i, 'SECURITY DEFINER without a fixed search_path.'],
	['policy-using-true', 'warn', 'security', SQL, /using\s*\(\s*true\s*\)/i, 'This policy lets every row through. Confirm the table is meant to be public.'],
	['positive-tabindex', 'error', 'accessibility', SVELTE, /tabindex=["{]*[1-9]/, 'A positive tabindex overrides the natural focus order.'],
	['outline-none', 'warn', 'accessibility', SVELTE, /class="(?![^"]*focus-visible:)[^"]*\boutline-none\b/, 'The focus outline is removed without a focus-visible replacement.'],
	['zoom-blocked', 'error', 'accessibility', /\.html$/, /(maximum-scale=1|user-scalable=no)/, 'Zooming is blocked for people with low vision.'],
	['legacy-export-let', 'warn', 'modernization', SVELTE, /^\s*export let /m, 'Svelte 4 props. Use $props().'],
	['legacy-reactive', 'warn', 'modernization', SVELTE, /^\s*\$:\s/m, 'Svelte 4 reactive statement. Use $derived, or $effect for side effects.'],
	['legacy-events', 'warn', 'modernization', SVELTE, /\son:[a-z]+/, 'Svelte 4 event directive. Use onclick and friends.'],
	['legacy-slot', 'warn', 'modernization', SVELTE, /<slot[\s/>]/, 'Slots are legacy. Use snippets and {@render}.'],
	['kit2-lib-alias', 'warn', 'modernization', CODE, /from\s+['"]\$lib/, 'SvelteKit 3 replaces $lib with #lib subpath imports.'],
	['kit2-app-stores', 'error', 'modernization', CODE, /['"]\$app\/stores['"]/, '$app/stores was removed in SvelteKit 3. Use $app/state.'],
	['kit2-environment', 'warn', 'modernization', CODE, /['"](\$app\/environment|\$env\/[a-z/]+)['"]/, 'Deprecated in SvelteKit 3. Use $app/env and src/env.ts.'],
	['kit2-service-worker', 'error', 'modernization', CODE, /['"]\$service-worker['"]/, '$service-worker was removed in SvelteKit 3.'],
	['state-from-effect', 'warn', 'quality', SVELTE, /\$effect\(\(\)\s*=>\s*\{\s*\w+\s*=[^=][^;{}]*;?\s*\}\)/, 'State assigned inside $effect. This is usually a $derived.']
];

export function audit(dir) {
	const project = inspect(dir);
	const findings = [];
	const add = (id, severity, topic, file, line, message) => findings.push({ id, severity, topic, file, line, message });
	if (!project.exists) throw new Error(`No package.json in ${dir}.`);

	const tables = new Map();
	const secured = new Set();
	for (const file of sourceFiles(dir)) {
		const text = readFileSync(join(dir, file), 'utf8');
		for (const [id, severity, topic, filter, pattern, message] of RULES) {
			if (!filter.test(file) || (topic === 'security' && TEST.test(file))) continue;
			for (const match of text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
				const offset = match.index + (match[0].length - match[0].trimStart().length);
				add(id, severity, topic, file, text.slice(0, offset).split('\n').length, message);
			}
		}
		if (SQL.test(file)) {
			const name = String.raw`(?:"?public"?\.)"?(\w+)"?`;
			for (const match of text.matchAll(new RegExp(String.raw`create\s+table\s+(?:if\s+not\s+exists\s+)?${name}`, 'gi'))) {
				tables.set(match[1].toLowerCase(), { file, line: text.slice(0, match.index).split('\n').length });
			}
			for (const match of text.matchAll(new RegExp(String.raw`alter\s+table\s+(?:only\s+)?${name}\s+enable\s+row\s+level\s+security`, 'gi'))) {
				secured.add(match[1].toLowerCase());
			}
		}
	}
	for (const [table, { file, line }] of tables) {
		if (!secured.has(table)) add('rls-missing', 'error', 'security', file, line, `public.${table} is created without row level security.`);
	}

	const { versions, markers, lockfiles, scripts } = project;
	const root = (id, severity, topic, message) => add(id, severity, topic, 'package.json', 1, message);
	if (versions.svelte && major(versions.svelte) < 5) root('svelte-version', 'error', 'modernization', `Svelte ${versions.svelte}: runes need Svelte 5.`);
	if (versions['@sveltejs/kit'] && major(versions['@sveltejs/kit']) < 3) root('kit-version', 'warn', 'modernization', `SvelteKit ${versions['@sveltejs/kit']}: version 3 is current.`);
	if (markers.svelteConfig && major(versions['@sveltejs/kit']) >= 3) root('svelte-config', 'error', 'modernization', 'svelte.config.js is ignored by SvelteKit 3. Move it into vite.config.ts.');
	if (versions.tailwindcss && major(versions.tailwindcss) < 4) root('tailwind-version', 'warn', 'modernization', `Tailwind CSS ${versions.tailwindcss}: version 4 is current.`);
	if (lockfiles.length === 0) root('no-lockfile', 'error', 'reproducibility', 'No lockfile. Install once and commit it.');
	if (lockfiles.length > 1) root('several-lockfiles', 'error', 'reproducibility', `Several lockfiles: ${lockfiles.join(', ')}. Keep one.`);
	for (const script of ['check', 'lint', 'test']) {
		if (!scripts[script]) root(`no-${script}-script`, 'warn', 'quality', `No "${script}" script.`);
	}
	findings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
	return { project, findings };
}
