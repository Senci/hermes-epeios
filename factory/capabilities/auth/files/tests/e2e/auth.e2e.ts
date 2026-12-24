import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { base, login, newEmail, next, PASSWORD } from './login';

const originOf = (baseURL = '') => new URL(baseURL).origin;

/** Changes the session cookie the way someone with access to the browser could. */
async function editSession(page: Page, edit: (session: Record<string, unknown>) => void) {
	const cookies = await page.context().cookies();
	const cookie = cookies.find(({ name }) => name.endsWith('-auth-token'));
	if (!cookie) throw new Error('No session cookie');
	const prefix = 'base64-';
	const value = Buffer.from(cookie.value.slice(prefix.length), 'base64url').toString();
	const session = JSON.parse(value) as Record<string, unknown>;
	edit(session);
	const edited = Buffer.from(JSON.stringify(session)).toString('base64url');
	await page.context().addCookies([{ ...cookie, value: prefix + edited }]);
}

test('sends signed-out visitors to the login page and back afterwards', async ({ page }) => {
	await page.goto('./account?tab=1');
	await expect(page).toHaveURL(`./login?${next('/account?tab=1')}`);
	await login(page, page.url());
	await expect(page).toHaveURL('./account?tab=1');
});

test('keeps the language when it redirects', async ({ page }) => {
	await page.goto('./de/account');
	await expect(page).toHaveURL(`./de/login?${next('/de/account')}`);
	await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('follows a change of language on the login page', async ({ page }) => {
	await page.goto('./account?tab=1');
	await page.getByRole('navigation', { name: 'Language' }).getByText('de').click();
	await expect(page).toHaveURL(`./de/login?${next('/account?tab=1')}`);
	await page.getByLabel('E-Mail').fill(newEmail());
	await page.getByLabel('Passwort').fill(PASSWORD);
	await page.getByRole('main').getByRole('button', { name: 'Anmelden' }).click();
	await expect(page).toHaveURL('./de/account?tab=1');
});

test('protects data requests and form actions too', async ({ request, baseURL }) => {
	const data = await request.get('./account/__data.json');
	expect(await data.json()).toMatchObject({
		type: 'redirect',
		location: `${base}/login?${next('/account')}`
	});

	const action = await request.post('./account?/password', {
		form: { password: 'another-password' },
		headers: { origin: originOf(baseURL), accept: 'text/html' },
		maxRedirects: 0
	});
	expect(action.status()).toBe(303);
	expect(action.headers().location).toBe(`${base}/login?${next('/account')}`);
});

test('does not believe a forged session', async ({ page }) => {
	await login(page);
	await editSession(page, (session) => {
		const [header, , signature] = String(session.access_token).split('.');
		const exp = Math.floor(Date.now() / 1000) + 3600;
		const claims = Buffer.from(JSON.stringify({ sub: 'someone-else', exp })).toString('base64url');
		session.access_token = [header, claims, signature].join('.');
	});
	await page.goto('./account');
	await expect(page).toHaveURL(`./login?${next('/account')}`);
});

test('renews an expired session', async ({ page }) => {
	await login(page);
	await editSession(page, (session) => (session.expires_at = 1));
	// Asked directly, because browsers hide the cookies of responses that pass a service worker.
	const response = await page.request.get('./account', { maxRedirects: 0 });
	expect(response.status()).toBe(200);
	const headers = response.headers();
	expect(headers['set-cookie']).toContain('-auth-token');
	expect(headers['cache-control']).toContain('no-store');

	await page.goto('./account');
	await expect(page).toHaveURL('./account');
});

test('signs in while an older session has expired', async ({ page, baseURL }) => {
	await login(page);
	await editSession(page, (session) => (session.expires_at = 1));
	// One request renews the old session and starts the new one.
	const response = await page.request.post('./login', {
		form: { email: newEmail(), password: PASSWORD },
		headers: { origin: originOf(baseURL), accept: 'text/html' },
		maxRedirects: 0
	});
	expect(response.status()).toBe(303);
	expect(response.headers()['cache-control']).toContain('no-store');
});

test('survives sessions that are revoked or incomplete', async ({ page, baseURL }) => {
	await login(page);
	for (const refresh_token of ['revoked', '', null]) {
		await editSession(page, (session) => Object.assign(session, { expires_at: 1, refresh_token }));
		const cookies = await page.context().cookies();
		const headers = {
			cookie: cookies.map(({ name, value }) => `${name}=${value}`).join('; '),
			origin: originOf(baseURL),
			accept: 'text/html'
		};
		const response = await fetch(`${baseURL}account`, { headers, redirect: 'manual' });
		expect(response.status).toBe(303);
		// The client works on after the response, where an error could end the server.
		for (let count = 0; count < 5; count += 1) {
			await page.waitForTimeout(50);
			expect((await fetch(`${baseURL}healthz`)).status).toBe(200);
		}
	}
});

test('explains a failed login without revealing whether the account exists', async ({ page }) => {
	await page.goto('./login');
	await page.getByLabel('Email').fill(newEmail());
	await page.getByLabel('Password').fill('wrong');
	await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByRole('alert')).toContainText('Signing in failed');
	await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('ties an error to its field and moves focus there', async ({ page }) => {
	await page.goto('./login');
	// The browser accepts an address without a top-level domain, the server does not.
	await page.getByLabel('Email').fill('someone@example');
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
	const email = page.getByLabel('Email');
	await expect(email).toHaveAttribute('aria-invalid', 'true');
	await expect(email).toHaveAccessibleDescription('Enter a valid email address.');
	await expect(email).toBeFocused();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('stores the session where neither scripts nor caches can read it', async ({ page }) => {
	const answer = page.waitForResponse((response) => response.request().method() === 'POST');
	await login(page);
	expect((await answer).headers()['cache-control']).toContain('no-store');
	const cookies = await page.context().cookies();
	const session = cookies.filter(({ name }) => name.includes('-auth-token'));
	expect(session.length).toBeGreaterThan(0);
	for (const cookie of session) {
		expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
	}
	expect((await page.request.get('./account')).headers()['cache-control']).toContain('no-store');
});

test('does not redirect to other sites', async ({ page, baseURL }) => {
	for (const target of [
		'https://example.com',
		'//example.com',
		'/\\example.com',
		'/.//example.com',
		'/de//example.com',
		'/de//',
		`${base}//example.com`,
		`${base}/de//example.com`,
		`${base}/..//example.com`
	]) {
		await page.context().clearCookies();
		await login(page, `./login?next=${encodeURIComponent(target)}`);
		expect(page.url().slice(0, baseURL?.length)).toBe(baseURL);
	}
});

test('signs out', async ({ page }) => {
	await login(page);
	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL('./login');
	await page.goto('./account');
	await expect(page).toHaveURL(`./login?${next('/account')}`);
});

test('signs up with an email to confirm', async ({ page }) => {
	await page.goto('./signup');
	await page.getByLabel('Email').fill(newEmail());
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByRole('alert')).toContainText('Check your inbox');
});

test('sets a new password from an emailed link', async ({ page }) => {
	await page.goto('./forgot-password');
	await page.getByLabel('Email').fill(newEmail());
	await page.getByRole('button', { name: 'Send link' }).click();
	await expect(page.getByRole('alert')).toContainText('Check your inbox');

	await page.goto(`./auth/confirm?token_hash=${newEmail()}&type=recovery&locale=de`);
	await expect(page).toHaveURL('./de/account');
	await expect(page.getByLabel('Aktuelles Passwort')).toHaveCount(0);
	await page.getByLabel('Neues Passwort').fill('another-password');
	await page.getByRole('button', { name: 'Passwort ändern' }).click();
	await expect(page.getByRole('alert')).toHaveText('Dein Passwort wurde geändert.');
});

test('explains an expired link', async ({ page }) => {
	await page.goto('./auth/confirm?token_hash=expired&type=email');
	await expect(page).toHaveURL('./login?expired');
	await expect(page.getByRole('alert')).toContainText('This link has expired');
});

test('asks for the current password before changing it', async ({ page }) => {
	await login(page, `./login?${next('/account')}`);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	await page.getByLabel('Current password').fill('wrong');
	await page.getByLabel('New password').fill('another-password');
	await page.getByRole('button', { name: 'Change password' }).click();
	await expect(page.getByLabel('Current password')).toBeFocused();
	await expect(page.getByLabel('Current password')).toHaveAccessibleDescription(
		'This is not your current password.'
	);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('signs in and out', async ({ page }) => {
		await login(page, `./login?${next('/account')}`);
		await expect(page).toHaveURL('./account');
		await page.getByRole('button', { name: 'Sign out' }).click();
		await expect(page).toHaveURL('./login');
	});
});
