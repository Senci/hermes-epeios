import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The first locale has no prefix in its addresses.
const locales = [{{pageLocales}}];
const paths = [
	// Add every public page.
	@@e2e.pages@@
];
const pages = paths.flatMap((path) =>
	locales.map((locale, index) =>
		index === 0 ? `.${path}` : `./${locale}${path === '/' ? '' : path}`
	)
);

for (const path of pages) {
	test.describe(path, () => {
		test('has a title, one main heading and no accessibility violations', async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => {
				if (message.type() === 'error') errors.push(message.text());
			});
			await page.goto(path);

			await expect(page).toHaveTitle(/\S/);
			await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
			const { violations } = await new AxeBuilder({ page }).analyze();
			expect(violations).toEqual([]);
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

test('has no accessibility violations in dark mode', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto(pages[0] ?? './');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations).toEqual([]);
});
