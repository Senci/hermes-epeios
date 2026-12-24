import { expect, test } from '@playwright/test';
@@website.e2e@@

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('all pages can be read and reached in both languages', async ({ page }) => {
		await page.goto('./');
		await page.getByRole('link', { name: 'About', exact: true }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('About');
		await page.getByRole('contentinfo').getByRole('link', { name: 'Legal notice' }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Legal notice');
		await page.getByRole('navigation', { name: 'Language' }).getByText('de').click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum');
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
	});
});
