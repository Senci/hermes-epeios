import { expect, test } from '@playwright/test';

test('the search announces the number of results and leads to a section', async ({ page }) => {
	await page.goto('./docs');
	const input = page.getByRole('searchbox');
	await expect(async () => {
		await input.fill('');
		await input.fill('policies pgTAP');
		await expect(page.getByRole('status').filter({ hasText: /\d/ })).toBeVisible({ timeout: 1000 });
	}).toPass();
	await page.getByRole('search').getByRole('link').first().click();
	await expect(page).toHaveURL(/\/docs\/how-to\/test-policies/);
	await expect(input).toHaveValue('');
});

test('the documentation says that it is in English and keeps the language', async ({ page }) => {
	await page.goto('./de/docs/reference');
	await expect(page.getByRole('article')).toHaveAttribute('lang', 'en');
	await expect(page.getByText('nur auf Englisch')).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the documentation can be read and browsed', async ({ page }) => {
		await page.goto('./');
		await page.getByRole('navigation', { name: 'Main' }).getByRole('link').first().click();
		const article = page.getByRole('article');
		await article.getByRole('link', { name: 'How-to guides' }).click();
		await article.getByRole('link', { name: 'Upgrade an old Svelte app' }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Upgrade an old Svelte app');
		await expect(article.getByText('epeios.mjs inspect')).toBeVisible();
	});

	test('a component page shows its first example and says what is missing', async ({ page }) => {
		await page.goto('./components/button');
		await expect(page.getByText('The controls need JavaScript.')).toBeVisible();
		const preview = page.frameLocator('iframe');
		await expect(preview.getByRole('button', { name: 'Save changes' })).toBeVisible();
	});
});
