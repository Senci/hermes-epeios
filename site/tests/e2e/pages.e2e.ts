import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.describe.configure({ mode: 'parallel' });

// Every page that search engines are told about, in both languages.
const sitemap = readFileSync('build/sitemap.xml', 'utf8');
const pages = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(
	([, url = '']) => new URL(url).pathname
);
const previews = pages
	.filter((path) => path.includes('/components/') && !path.includes('/de/'))
	.map((path) => path.replace('/components/', '/preview/'));

for (const path of [...pages, ...previews]) {
	test.describe(path, () => {
		test('has a title, one main heading and no accessibility violations', async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => {
				if (message.type() === 'error') errors.push(message.text());
			});
			await page.goto(path, { waitUntil: 'networkidle' });

			await expect(page).toHaveTitle(/\S/);
			await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
			for (const colorScheme of ['light', 'dark'] as const) {
				await page.emulateMedia({ colorScheme });
				// Some colours change gradually, and halfway there is no contrast to measure.
				for (const frame of page.frames()) {
					await frame.waitForFunction(() => document.getAnimations().length === 0);
				}
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations, colorScheme).toEqual([]);
			}
			expect(errors).toEqual([]);
		});

		test('fits the viewport at 320 pixels', async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 640 });
			await page.goto(path);
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			);
			expect(overflow).toBe(0);
		});
	});
}

test('the skip link moves focus past the navigation', async ({ page }) => {
	await page.goto(pages[0] ?? './');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(page.locator(':focus')).toHaveAttribute('href', '#content');
	await page.keyboard.press('Enter');
	await expect(page.locator('#content')).toBeFocused();
});
