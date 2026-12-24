import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { login } from './login';

test('creates and deletes a project', async ({ page }) => {
	await login(page);
	await expect(page).toHaveURL('./projects');
	await expect(page.getByText('You have no projects yet.')).toBeVisible();

	await page.getByLabel('Name').fill('Garden');
	await page.getByRole('button', { name: 'Create project' }).click();
	await expect(page.getByRole('listitem').filter({ hasText: 'Garden' })).toBeVisible();
	await expect(page.getByLabel('Name')).toHaveValue('');
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

	await page.getByRole('button', { name: 'Delete Garden' }).click();
	await expect(page.getByText('You have no projects yet.')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('a double click creates one project', async ({ page }) => {
	await login(page);
	await page.getByLabel('Name').fill('Once');
	await page.getByRole('button', { name: 'Create project' }).dblclick();
	await expect(page.getByLabel('Name')).toHaveValue('');
	await page.reload();
	await expect(page.getByRole('listitem').filter({ hasText: 'Once' })).toHaveCount(1);
});

test('rejects a blank name', async ({ page }) => {
	await login(page);
	await page.getByLabel('Name').fill('   ');
	await page.getByRole('button', { name: 'Create project' }).click();
	await expect(page.getByLabel('Name')).toHaveAccessibleDescription('Use 1 to 80 characters.');
	await expect(page.getByLabel('Name')).toBeFocused();
});

test('fits the viewport at 320 pixels when signed in', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await login(page);
	await page.getByLabel('Name').fill('x'.repeat(80));
	await page.getByRole('button', { name: 'Create project' }).click();
	await expect(page.getByRole('listitem').filter({ hasText: 'xxx' })).toBeVisible();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});
