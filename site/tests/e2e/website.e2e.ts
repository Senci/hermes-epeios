import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

test('sets no cookies and asks no other server', async ({ page, context, baseURL }) => {
	const foreign: string[] = [];
	page.on('request', (request) => {
		const url = request.url();
		if (/^https?:/.test(url) && !url.startsWith(baseURL ?? '')) foreign.push(url);
	});
	for (const path of ['./', './de', './docs', './components/chat']) {
		await page.goto(path, { waitUntil: 'networkidle' });
	}
	expect(foreign).toEqual([]);
	expect(await context.cookies()).toEqual([]);
});

test('the language links lead to the same page', async ({ page }) => {
	await page.goto('./components/alert?variant=destructive');
	await page.getByRole('navigation', { name: 'Language' }).getByText('de').click();
	await expect(page).toHaveURL(/\/de\/components\/alert\?variant=destructive$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hinweis');
});

test('an unknown address shows an error page in the frame of the site', async ({ page }) => {
	await page.goto('./nowhere');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
	await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
});

test('all links in the built files lead somewhere', () => {
	const files = readdirSync('build', { recursive: true, encoding: 'utf8' });
	const pages = new Map(
		files
			.filter((file) => file.endsWith('.html') && file !== '404.html')
			.map((file) => [
				`/${file.replaceAll('\\', '/').replace(/(^|\/)index\.html$|\.html$/, '')}`,
				readFileSync(join('build', file), 'utf8')
			])
	);
	const base = process.env.BASE_PATH ?? '';
	const broken: string[] = [];
	let checked = 0;
	for (const [path, html] of pages) {
		for (const [, raw = ''] of html.matchAll(
			/<(?:a|link|iframe|script|img)\s[^>]*?(?:href|src)="([^"]+)"/g
		)) {
			const url = new URL(raw.replaceAll('&amp;', '&'), `http://site${base}${path}`);
			checked += 1;
			const repository = /^\/Senci\/hermes-epeios\/blob\/main\/(.+)$/.exec(url.pathname)?.[1];
			if (repository) {
				if (!existsSync(resolve('..', repository))) broken.push(`${path}: ${raw}`);
			} else if (url.host === 'site') {
				const target = decodeURIComponent(url.pathname.slice(base.length)) || '/';
				const page = pages.get(target);
				const exists = page !== undefined || existsSync(join('build', target));
				const anchor = !url.hash || page?.includes(`id="${url.hash.slice(1)}"`);
				if (!url.pathname.startsWith(base) || !exists || !anchor) broken.push(`${path}: ${raw}`);
			}
		}
	}
	expect(broken).toEqual([]);
	expect(checked).toBeGreaterThan(1000);
});
