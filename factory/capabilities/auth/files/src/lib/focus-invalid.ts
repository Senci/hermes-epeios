import type { SubmitFunction } from '$app/forms';
import { tick } from 'svelte';

/** For `use:enhance`: sends a form once at a time and moves focus to the first rejected field. */
export const focusInvalid: SubmitFunction = ({ formElement, cancel }) => {
	if (formElement.ariaBusy) return cancel();
	formElement.ariaBusy = 'true';
	return async ({ update }) => {
		await update();
		formElement.ariaBusy = null;
		await tick();
		formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	};
};
