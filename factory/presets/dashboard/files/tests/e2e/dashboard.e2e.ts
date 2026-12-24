import { expect, test } from '@playwright/test';
@@dashboard.e2e@@

test('the start page leads to the dashboard in the same language', async ({ page }) => {
	await page.goto('./de');
	await expect(page).toHaveURL(/\/de\/dashboard$/);
});

test('the period is kept in the address, and an unknown one falls back', async ({ page }) => {
	await page.goto('./dashboard');
	await page.getByRole('link', { name: '7 days' }).click();
	await expect(page).toHaveURL(/\?days=7$/);
	await expect(page.getByRole('link', { name: '7 days' })).toHaveAttribute('aria-current', 'true');
	const rows = page.getByRole('table', { name: 'Revenue per day' }).getByRole('row');
	await expect(rows).toHaveCount(8);

	await page.goto('./dashboard?days=1e9');
	await expect(page.getByRole('link', { name: '30 days' })).toHaveAttribute('aria-current', 'true');
});

test('another language opens with the same period, in a new tab too', async ({ page, context }) => {
	await page.goto('./dashboard?days=7');
	const german = page.getByRole('navigation', { name: 'Language' }).getByText('de');
	await expect(page.locator('.lc-area-path').first()).toBeVisible();
	const opened = context.waitForEvent('page');
	await german.click({ button: 'middle' });
	await expect(await opened).toHaveURL(/\/de\/dashboard\?days=7$/);
	await german.click();
	await expect(page).toHaveURL(/\/de\/dashboard\?days=7$/);
});

test('orders can be searched by their visible status', async ({ page }) => {
	await page.goto('./dashboard');
	const table = page.getByRole('table', { name: 'Latest orders' });
	await expect(page.locator('.lc-area-path').first()).toBeVisible();
	await page.getByLabel('Search').fill('refunded');
	await expect(table.getByRole('row').nth(1)).toContainText('Refunded');
	await expect(table.getByText('Paid')).toHaveCount(0);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('figures, chart data and the period links work', async ({ page }) => {
		await page.goto('./dashboard');
		await page.getByRole('link', { name: '90 days' }).click();
		const rows = page.getByRole('table', { name: 'Revenue per day' }).getByRole('row');
		await expect(rows).toHaveCount(91);
		await expect(rows.last()).toBeVisible();
	});
});
