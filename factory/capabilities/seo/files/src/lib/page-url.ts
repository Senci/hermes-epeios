import { address } from '#lib/navigation.js';
import type { Locale } from '#lib/paraglide/runtime.js';

/** Public address of a page. */
export const pageUrl = (path: string, locale: Locale, origin: string) =>
	new URL(address(path, locale), origin).href;
