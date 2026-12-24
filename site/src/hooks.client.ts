import type { ClientInit } from '@sveltejs/kit/hooks';
import { getLocale, getTextDirection } from '#lib/paraglide/runtime.js';

/** The fallback page is built once, in the base locale, and shown in every language. */
export const init: ClientInit = () => {
	document.documentElement.lang = getLocale();
	document.documentElement.dir = getTextDirection();
};
