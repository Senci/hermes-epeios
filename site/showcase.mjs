// Generates every preset, takes its screenshots, and builds those that need no server as live demos.
//   node showcase.mjs                 all presets
//   node showcase.mjs website         only these
// Writes showcase/ and static/demo/. Neither is committed; the site also builds without them.
import { spawnSync } from 'node:child_process';
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { create } from '../factory/lib/apply.mjs';
import { loadModules } from '../factory/lib/compose.mjs';

const site = import.meta.dirname;
const images = join(site, 'showcase');
const demos = join(site, 'static/demo');
const live = ['interactive-tool', 'knowledge-base', 'pwa-app', 'website'];

/** What to do before the picture is taken, as the body of a Playwright test. */
const steps = {
	'ai-app': `
		await page.goto('./');
		await page.getByLabel('Your message').fill('Which wood should I use for a garden bench?');
		await page.getByRole('button', { name: 'Send' }).click();
		await expect(page.getByRole('log')).toContainText('You said: Which wood');
		await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();`,
	dashboard: `
		await page.goto('./dashboard');
		await expect(page.locator('figure svg').first()).toBeVisible();`,
	'desktop-app': `
		await page.goto('./');
		await page.getByRole('textbox', { name: 'Your note' }).fill('Buy oak planks\\nSharpen the plane');
		await page.getByRole('button', { name: 'Save' }).click();`,
	fullstack: `
		await login(page);
		for (const name of ['Garden bench', 'Bookshelf']) {
			await page.getByLabel('Name').fill(name);
			await page.getByRole('button', { name: 'Create project' }).click();
			await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
		}`,
	'knowledge-base': `await page.goto('./docs/guides/structure');`,
	'pwa-app': `
		await page.goto('./');
		for (const name of ['Oak planks', 'Wood glue', 'Sandpaper']) {
			await page.getByRole('textbox', { name: 'New entry' }).fill(name);
			await page.getByRole('button', { name: 'Add', exact: true }).click();
			await expect(page.getByRole('checkbox', { name })).toBeVisible();
		}
		await page.getByRole('checkbox', { name: 'Wood glue' }).check();`
};

const spec = (id) => `
import { expect, test } from '@playwright/test';
${id === 'fullstack' ? "import { login } from './login';" : ''}
test.use({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1.5 });
for (const colorScheme of ['light', 'dark'] as const) {
	test(colorScheme, async ({ page }) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
		// A picture of an error page would go unnoticed.
		page.on('response', (response) => expect.soft(response.status(), response.url()).toBeLessThan(400));
		${steps[id] ?? "await page.goto('./');"}
		await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
		await page.mouse.move(0, 0);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await page.screenshot({ path: \`${images}/${id}-\${colorScheme}.png\`, animations: 'disabled' });
	});
}
`;

// The plugin for Hermes Desktop has no pages of its own: its preview runs on a stand-in for the host.
const preview = `
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server = await createServer({ server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const colorScheme of ['light', 'dark']) {
	const page = await browser.newPage({ colorScheme, viewport: { width: 960, height: 600 }, deviceScaleFactor: 1.5 });
	await page.goto(server.resolvedUrls.local[0]);
	await page.getByRole('button').first().click();
	await page.screenshot({ path: \`${images}/hermes-desktop-app-\${colorScheme}.png\` });
}
await browser.close();
await server.close();
`;

function run(cwd, env, command, ...args) {
	const { status } = spawnSync(command, args, {
		cwd,
		env: { ...process.env, ...env },
		stdio: 'inherit'
	});
	if (status !== 0) throw new Error(`${command} ${args.join(' ')} failed in ${cwd}.`);
}

/** The demos hold sample texts, which nobody should find through a search engine. */
function hideFromSearch(dir) {
	for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
		if (!file.endsWith('.html')) continue;
		const path = join(dir, file);
		writeFileSync(
			path,
			readFileSync(path, 'utf8').replace('<head>', '<head><meta name="robots" content="noindex" />')
		);
	}
}

const presets = [...loadModules().values()]
	.filter(({ kind, id }) => kind === 'presets' && id !== 'minimal')
	.map(({ id }) => id);
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !presets.includes(id));
if (unknown.length)
	throw new Error(`Unknown: ${unknown.join(', ')}. Known: ${presets.join(', ')}.`);

mkdirSync(images, { recursive: true });
for (const id of wanted.length ? wanted : presets) {
	console.log(`\n=== ${id}`);
	const root = mkdtempSync(join(tmpdir(), 'epeios-showcase-'));
	const dir = join(root, id);
	const isLive = live.includes(id);
	const env = { BASE_PATH: isLive ? `${process.env.BASE_PATH ?? ''}/demo/${id}` : '' };
	create(dir, { name: id, preset: id });
	run(dir, env, 'bun', 'install');
	if (id === 'hermes-desktop-app') {
		writeFileSync(join(dir, 'showcase.mjs'), preview);
		run(dir, env, 'node', 'showcase.mjs');
	} else {
		run(dir, env, 'bun', 'run', 'build');
		writeFileSync(join(dir, 'tests/e2e/showcase.e2e.ts'), spec(id));
		run(dir, env, 'bun', 'run', 'playwright', 'test', 'tests/e2e/showcase', '--project', 'desktop');
	}
	if (isLive) {
		rmSync(join(demos, id), { recursive: true, force: true });
		cpSync(join(dir, 'build'), join(demos, id), { recursive: true });
		hideFromSearch(join(demos, id));
	}
	rmSync(root, { recursive: true, force: true });
}
