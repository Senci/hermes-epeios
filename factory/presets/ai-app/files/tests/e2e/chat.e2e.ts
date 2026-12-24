import { expect, test, type Page } from '@playwright/test';
@@chat.e2e@@

async function send(page: Page, text: string) {
	await page.goto('./');
	await page.getByLabel('Your message').fill(text);
	await page.getByRole('button', { name: 'Send' }).click();
}

test('streams an answer', async ({ page }) => {
	await send(page, 'Hello there');
	await expect(page.getByRole('log')).toContainText('You said: Hello there');
	await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
});

test('stops an answer', async ({ page }) => {
	await send(page, 'endless');
	await expect(page.getByRole('log')).toContainText('more more');
	await page.getByRole('button', { name: 'Stop' }).click();
	await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
	await expect(page.getByRole('alert')).toBeHidden();
});

test('can try again after an error', async ({ page }, { project }) => {
	await send(page, `fail ${project.name} ${Date.now()}`);
	await expect(page.getByRole('alert')).toContainText('could not be loaded');

	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByRole('log')).toContainText('You said: fail');
	await expect(page.getByRole('alert')).toBeHidden();
});

test('rejects oversize requests', async ({ page }) => {
	const parts = [{ type: 'text', text: 'x'.repeat(20_001) }];
	const response = await page.request.post('./api/chat', {
		data: { messages: [{ id: '1', role: 'user', parts }] }
	});
	expect(response.status()).toBe(413);
});
