import type { Path } from '$app/types';
import { localizeHref, type Locale } from '#lib/paraglide/runtime.js';
@@nav.imports@@

/** Adds the locale prefix to an in-app path. Pass the result to `resolve()`. */
export function localized(path: string, locale?: Locale): Path {
	// `/de`, not `/de/`: that is the address the pages are built for.
	return localizeHref(path, { locale }).replace(/^([^?#]+)\/(?=$|[?#])/, '$1') as Path;
}

export const mainNavigation: { path: string; label: () => string }[] = [
	// `label` is a function so that it follows the current locale.
	@@nav.items@@
];
