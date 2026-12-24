import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FormField from './form-field.svelte';

it('describes the input with its hint', async () => {
	await render(FormField, { name: 'email', label: 'Email', hint: 'Work address' });
	const input = page.getByLabelText('Email');
	await expect.element(input).toHaveAccessibleDescription('Work address');
	await expect.element(input).not.toHaveAttribute('aria-invalid');
});

it('marks the input as invalid and describes it with the error', async () => {
	await render(FormField, { name: 'email', label: 'Email', hint: 'Hint', errors: ['Not valid'] });
	const input = page.getByLabelText('Email');
	await expect.element(input).toHaveAccessibleDescription('Not valid');
	await expect.element(input).toHaveAttribute('aria-invalid', 'true');
});
