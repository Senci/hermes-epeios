import { expect, test } from '@playwright/test';

test('controls change the preview, the code and the address', async ({ page }) => {
	await page.goto('./components/button');
	const button = page.frameLocator('iframe').getByRole('button');
	await expect(button).toHaveText('Save changes');

	await page.getByLabel('variant').selectOption('destructive');
	await page.getByLabel('label').fill('Remove');
	await page.getByLabel('disabled').check();
	await expect(button).toHaveText('Remove');
	await expect(button).toBeDisabled();
	await expect(
		page.getByText('<Button variant="destructive" disabled>Remove</Button>')
	).toBeVisible();
	await expect(page).toHaveURL(
		/\/components\/button\?variant=destructive&label=Remove&disabled=true$/
	);

	await page.reload();
	await expect(button).toHaveText('Remove');
	await expect(page.getByLabel('variant')).toHaveValue('destructive');
});

test('examples are links that set the state and keep the position', async ({ page }) => {
	await page.goto('./components/badge');
	const examples = page.getByRole('navigation', { name: 'Examples' });
	await examples.getByRole('link', { name: 'Secondary' }).click();
	await expect(page.frameLocator('iframe').getByText('Draft')).toBeVisible();
	await expect(examples.getByRole('link', { name: 'Secondary' })).toHaveAttribute(
		'aria-current',
		'true'
	);
	await page.goBack();
	await expect(page.frameLocator('iframe').getByText('Shipped')).toBeVisible();
});

test('width and appearance apply to the preview only', async ({ page }) => {
	await page.goto('./components/card?theme=dark&width=320');
	const preview = page.frameLocator('iframe');
	await expect(preview.locator('html')).toHaveAttribute('data-theme', 'dark');
	expect((await page.locator('iframe').boundingBox())?.width).toBe(320);
	const background = () =>
		preview.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);
	const dark = await background();

	// By keyboard, as a radio group works.
	await page.getByRole('radio', { name: 'Dark' }).focus();
	await page.keyboard.press('ArrowLeft');
	await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
	expect(await background()).not.toBe(dark);
	await expect(page).toHaveURL(/theme=light/);
	await expect(page.locator('html')).not.toHaveAttribute('data-theme');
});

test('the chat streams an answer without a server, and can fail', async ({ page }) => {
	await page.goto('./components/chat');
	const preview = page.frameLocator('iframe');
	const send = async () => {
		await expect(preview.getByRole('button', { name: 'Send' })).toBeVisible();
		await preview.getByLabel('Your message').fill('Hello');
		await preview.getByLabel('Your message').press('Enter');
	};
	await expect(page.getByText('There is no language model behind this page.')).toBeVisible();
	await send();
	await expect(preview.getByRole('log')).toContainText('not from a language model');
	await preview.getByRole('button', { name: 'Stop' }).click();

	await page.getByLabel('answer').selectOption('failure');
	await send();
	await expect(preview.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('the form field shows errors without a server', async ({ page }) => {
	await page.goto('./components/form-field');
	const preview = page.frameLocator('iframe');
	await expect(preview.getByText('We only use it to sign you in.')).toBeVisible();
	const input = preview.getByLabel('Email');
	await expect(async () => {
		await input.fill('nobody');
		await preview.getByRole('button', { name: 'Submit' }).click();
		await expect(input).toHaveAttribute('aria-invalid', 'true', { timeout: 500 });
	}).toPass();
	await expect(input).toBeFocused();
	await input.fill('anna@example.org');
	await input.press('Enter');
	await expect(input).not.toHaveAttribute('aria-invalid');
});

test('the update prompt reloads the preview and nothing else', async ({ page }) => {
	await page.goto('./components/update-prompt');
	const preview = page.frameLocator('iframe');
	await page.evaluate(() => Object.assign(window, { untouched: true }));
	const reloaded = page.waitForEvent('framenavigated', (frame) => frame !== page.mainFrame());
	await preview.getByRole('button', { name: 'Reload' }).click();
	await reloaded;
	expect(await page.evaluate(() => 'untouched' in window)).toBe(true);

	await page.getByLabel('waiting').uncheck();
	await expect(preview.getByRole('button', { name: 'Reload' })).toHaveCount(0);
});

test('the search preview finds real sections and opens them in the page', async ({ page }) => {
	await page.goto('./components/docs-search');
	const preview = page.frameLocator('iframe');
	const input = preview.getByRole('searchbox');
	await expect(async () => {
		await input.fill('');
		await input.fill('pgTAP');
		await expect(preview.getByRole('link').first()).toBeVisible({ timeout: 1000 });
	}).toPass();
	await preview.getByRole('link').first().click();
	await expect(page).toHaveURL(/\/docs\//);
});

test('the seo preview lists what is in the head', async ({ page }) => {
	await page.goto('./components/seo?title=Hours&type=article');
	const preview = page.frameLocator('iframe');
	await expect(preview.getByText('<title>Hours · Epeios</title>')).toBeVisible();
	await expect(preview.getByText('property="og:type" content="article"')).toBeVisible();
});

test('chart, table and canvas work in the preview', async ({ page }) => {
	await page.goto('./components/area-chart');
	const preview = page.frameLocator('iframe');
	await expect(preview.locator('.lc-area-path')).toHaveCount(2);
	await page.goto('./components/data-table?pageSize=20');
	await expect(preview.getByRole('row')).toHaveCount(14);
	await page.goto('./components/flow-canvas');
	await expect(preview.getByRole('application')).toBeVisible();
	await expect(preview.locator('.svelte-flow__node')).toHaveCount(5);
});
