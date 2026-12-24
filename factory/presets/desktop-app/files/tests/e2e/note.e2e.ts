import { expect, test } from '@playwright/test';

test('keeps the note after a reload', async ({ page }) => {
	await page.goto('./');
	await page.getByRole('textbox', { name: 'Your note' }).fill('Buy oak planks');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Saved.');
	await page.reload();
	await expect(page.getByRole('textbox', { name: 'Your note' })).toHaveValue('Buy oak planks');
});

test('switches the language without a localized URL', async ({ page }) => {
	await page.goto('./');
	await page.getByRole('button', { name: 'de', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notiz');
	await expect(page.locator('html')).toHaveAttribute('lang', 'de');
	expect(new URL(page.url()).pathname).toBe('/');
});
