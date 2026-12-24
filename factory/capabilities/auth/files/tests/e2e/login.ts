import { expect, type Page } from '@playwright/test';

/** The one password tests/e2e/supabase-stub.mjs accepts, for any address. */
export const PASSWORD = 'e2e-password';

export const base = process.env.BASE_PATH ?? '';

/** The query of the login page that leads back to `path`. */
export const next = (path: string) => `next=${encodeURIComponent(base + path)}`;

/** A fresh account. Tests share the stub, so none may rely on the data of another. */
export const newEmail = () => `${crypto.randomUUID()}@example.com`;

export async function login(page: Page, path = './login', email = newEmail()) {
	await page.goto(path);
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
	return email;
}
