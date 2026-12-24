import { expect, test } from '@playwright/test';

test('the start page finds an article by a word in its text', async ({ page }) => {
	await page.goto('./');
	const input = page.getByRole('searchbox', { name: 'Search the documentation' });
	await expect(async () => {
		await input.fill('');
		await input.fill('synonyms');
		await expect(page.getByText('1 result', { exact: true })).toBeVisible({ timeout: 1000 });
	}).toPass();
	await page.getByRole('link', { name: 'Use the words of your readers' }).click();
	await expect(page).toHaveURL('./docs/guides/find#use-the-words-of-your-readers');
});
