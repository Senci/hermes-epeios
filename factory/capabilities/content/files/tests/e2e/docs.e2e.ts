import { expect, test } from '@playwright/test';

test('the search announces the number of results and leads to a section', async ({ page }) => {
	await page.goto('./docs');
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
@@docs.e2e@@
