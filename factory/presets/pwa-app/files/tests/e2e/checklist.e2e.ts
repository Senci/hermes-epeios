import { expect, test } from '@playwright/test';

test('entries can be added, completed and deleted', async ({ page }) => {
	await page.goto('./');
	const input = page.getByRole('textbox', { name: 'New entry' });
	await input.fill('  Milk ');
	await input.press('Enter');
	await expect(input).toHaveValue('');
	await input.fill('Bread');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await expect(page.getByText('2 open')).toBeVisible();

	await page.getByRole('checkbox', { name: 'Milk' }).check();
	await expect(page.getByText('1 open')).toBeVisible();
	await page.reload();
	await expect(page.getByRole('checkbox', { name: 'Milk' })).toBeChecked();

	await page.getByRole('button', { name: 'Delete “Milk”' }).click();
	await expect(page.getByRole('listitem')).toHaveText(['Bread']);
	await expect(input).toBeFocused();
});

test('works without a connection', async ({ page, context }) => {
	await page.goto('./');
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
	await context.setOffline(true);

	await page.reload();
	await page.getByRole('textbox', { name: 'New entry' }).fill('Written offline');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await expect(page.getByRole('checkbox', { name: 'Written offline' })).toBeVisible();

	await page.reload();
	await expect(page.getByRole('checkbox', { name: 'Written offline' })).toBeVisible();
	await page.getByRole('navigation', { name: 'Language' }).getByText('de').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Checkliste');
	await expect(page.getByRole('checkbox', { name: 'Written offline' })).toBeVisible();
});
