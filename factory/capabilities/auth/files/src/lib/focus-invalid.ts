import type { SubmitFunction } from '$app/forms';
import { tick } from 'svelte';

/** For `use:enhance`: moves focus to the first field the server rejected. */
export const focusInvalid: SubmitFunction = ({ formElement }) => {
	return async ({ update }) => {
		await update();
		await tick();
		formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	};
};
