import { StrictMode, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { ROUTES_AREA, createContext } from './dev/sdk.js';
import plugin from './plugin.js';

it('mounts the app in a shadow root and cleans up', async () => {
	const { ctx, contributions } = createContext();
	plugin.register(ctx);
	const render = contributions.find(({ area }) => area === ROUTES_AREA)?.render;
	expect(render).toBeDefined();

	const container = document.body.appendChild(document.createElement('div'));
	const stylesBefore = document.head.querySelectorAll('style').length;
	const root = createRoot(container);
	// Strict mode runs effects twice, as a hot reload in Hermes does.
	root.render(createElement(StrictMode, null, createElement(render!)));

	const button = page.getByRole('button', { name: 'Clicked 0 times' });
	await expect.element(button).toBeVisible();
	await button.click();
	await expect.element(page.getByRole('button', { name: 'Clicked 1 times' })).toBeVisible();
	expect(ctx.storage.get('count', 0)).toBe(1);
	expect(document.head.querySelectorAll('style')).toHaveLength(stylesBefore);

	root.unmount();
	await expect.poll(() => container.childElementCount).toBe(0);
});
