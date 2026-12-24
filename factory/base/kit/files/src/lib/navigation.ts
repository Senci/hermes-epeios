import type { Path } from '$app/types';
import { localizeHref, type Locale } from '#lib/paraglide/runtime.js';
@@nav.imports@@

/** Adds the locale prefix to an in-app path. Pass the result to `resolve()`. */
export function localized(path: string, locale?: Locale): Path {
	return localizeHref(path, { locale }) as Path;
}

export const mainNavigation: { path: string; label: () => string }[] = [
	// `label` is a function so that it follows the current locale.
	@@nav.items@@
];
