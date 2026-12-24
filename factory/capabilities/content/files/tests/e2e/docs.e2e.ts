import { expect, test } from '@playwright/test';

test('the search announces the number of results and leads to a section', async ({ page }) => {
	await page.goto('/docs');
	const input = page.getByRole('searchbox');
	await expect(async () => {
		await input.fill('');
		await input.fill('frontmatter');
		await expect(page.getByRole('status').filter({ hasText: /\d/ })).toBeVisible({ timeout: 1000 });
	}).toPass();
	await page.getByRole('search').getByRole('link').first().click();
	await expect(page).toHaveURL(/\/docs\/writing/);
	await expect(input).toHaveValue('');
});

test('a document without a translation says so and keeps the language', async ({ page }) => {
	await page.goto('/de/docs/writing');
	await expect(page.getByRole('article')).toHaveAttribute('lang', 'en');
	await expect(page.getByText('noch nicht übersetzt')).toBeVisible();
});
