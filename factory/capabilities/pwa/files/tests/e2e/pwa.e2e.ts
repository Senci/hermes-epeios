import { expect, test, type Page } from '@playwright/test';

async function openWithWorker(page: Page, path: string) {
	await page.goto(path);
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test('the manifest is linked and complete', async ({ page, request, baseURL }) => {
	await page.goto('./');
	const href = await page.locator('link[rel="manifest"]').getAttribute('href');
	const address = new URL(href ?? '', page.url()).href;
	const response = await request.get(address);
	const manifest = (await response.json()) as {
		name: string;
		start_url: string;
		scope: string;
		icons: { src: string; sizes: string; purpose?: string }[];
	};
	expect(manifest.name).toMatch(/\S/);
	expect(new URL(manifest.start_url, address).href).toBe(baseURL);
	expect(new URL(manifest.scope, address).href).toBe(baseURL);
	expect(manifest.icons.map(({ sizes }) => sizes)).toEqual(
		expect.arrayContaining(['192x192', '512x512'])
	);
	expect(manifest.icons.some(({ purpose }) => purpose === 'maskable')).toBe(true);
	for (const { src, sizes } of manifest.icons) {
		const size = await page.evaluate(async (url) => {
			const image = new Image();
			image.src = url;
			await image.decode();
			return `${image.naturalWidth}x${image.naturalHeight}`;
		}, new URL(src, address).href);
		expect(size).toBe(sizes);
	}
});

test('an unknown page shows the offline page in the right language', async ({ page, context }) => {
	await openWithWorker(page, './de');
	await context.setOffline(true);
	await page.goto('./de/some/unknown/page');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Du bist offline');
	// Styles load although the address is not the one the page was built for.
	await expect(page.locator('header')).toHaveCSS('border-bottom-width', '1px');
	await expect(page).toHaveURL('./de/some/unknown/page');
});

test('only files and prerendered pages are saved', async ({ page, baseURL }) => {
	await openWithWorker(page, './');
	await page.goto('./?visited');
	const saved = await page.evaluate(async () => {
		const [name = ''] = await caches.keys();
		const requests = await (await caches.open(name)).keys();
		return requests.map(({ url }) => url);
	});
	const paths = saved.map((url) => url.replace(baseURL ?? '', '/'));
	expect(paths).toContain('/offline');
	expect(paths.filter((path) => path.includes('?') || path.startsWith('/api'))).toEqual([]);
});

test('a new version waits until the reader accepts it', async ({ page }) => {
	await openWithWorker(page, './');
	const button = page.getByRole('status').getByRole('button');
	await expect(button).toHaveCount(0);
	// Another address in the same scope is an update to the browser, like changed content.
	await page.evaluate(() =>
		navigator.serviceWorker.register('./service-worker.js?next', { type: 'module' })
	);
	const controller = () => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
	await expect(button).toBeVisible();
	expect(await controller()).not.toContain('?next');

	const reloaded = page.waitForEvent('load');
	await button.click();
	await reloaded;
	expect(await controller()).toContain('?next');
});
