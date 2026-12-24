import { expect, test } from '@playwright/test';

test('a shared link restores the colours', async ({ page }) => {
	await page.goto('./?text=777777&on=ffffff');
	await expect(page.getByLabel('Contrast ratio')).toHaveText('4.47:1');
	const normal = page.getByRole('row', { name: 'Normal text, AA 4.5:1' });
	await expect(normal).toContainText('Fail');
	await expect(page.getByRole('row', { name: 'Large text, AA 3:1' })).toContainText('Pass');
});

test('a ratio just below a minimum is not rounded up to it', async ({ page }) => {
	await page.goto('./?text=008a2c&on=ffffff');
	await expect(page.getByLabel('Contrast ratio')).toHaveText('4.49:1');
	await expect(page.getByRole('row', { name: 'Normal text, AA 4.5:1' })).toContainText('Fail');
});

test('typing updates result and address, and keeps the last valid colours', async ({ page }) => {
	await page.goto('./?text=777777&on=ffffff');
	const text = page.getByLabel('Text colour, hex value');
	const ratio = page.getByLabel('Contrast ratio');
	await expect(text).toHaveValue('#777777');

	await text.fill('#000');
	await expect(ratio).toHaveText('21:1');
	await expect(page).toHaveURL('./?text=000000&on=ffffff');

	await text.fill('#00');
	await expect(text).toHaveAccessibleDescription(/three or six/);
	await expect(ratio).toHaveText('21:1');
	await expect(text).toBeFocused();
});
@@tool.e2e@@
