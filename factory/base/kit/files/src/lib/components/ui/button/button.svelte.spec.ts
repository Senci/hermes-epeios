import { createRawSnippet } from 'svelte';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Button } from './index.js';

const children = createRawSnippet(() => ({ render: () => '<span>Save</span>' }));

it('is a button that does not submit forms by default', async () => {
	const onclick = vi.fn();
	const screen = await render(Button, { children, onclick });
	const button = screen.getByRole('button', { name: 'Save' });
	await expect.element(button).toHaveAttribute('type', 'button');
	await button.click();
	expect(onclick).toHaveBeenCalledOnce();
});

it('renders a link when it has an href', async () => {
	const screen = await render(Button, { children, href: '/docs' });
	await expect.element(screen.getByRole('link', { name: 'Save' })).toHaveAttribute('href', '/docs');
});
