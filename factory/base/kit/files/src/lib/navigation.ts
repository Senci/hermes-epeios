import type { Path } from '$app/types';
import { deLocalizeHref, localizeHref, type Locale } from '#lib/paraglide/runtime.js';
@@nav.imports@@

// Defined in vite.config.ts. On the server `resolve()` gives relative addresses, so it cannot tell.
const base = (import.meta.env.BASE_PATH ?? '') as string;

/** Adds the locale prefix to an in-app path. Pass the result to `resolve()`. */
export function localized(path: string, locale?: Locale): Path {
	const href = localizeHref(base + path, { locale }).slice(base.length);
	// `/de`, not `/de/`: that is the address the pages are built for.
	return href.replace(/^([^?#]+)\/(?=$|[?#])/, '$1') as Path;
}

/** The same with the base path, for redirects and absolute URLs. */
export const address = (path: string, locale?: Locale) => base + localized(path, locale);

/** The opposite of `address()`: the in-app path, or nothing if `href` is not below the base path. */
export function delocalized(href: string): string {
	const path = deLocalizeHref(href);
	const inApp = path.slice(base.length);
	if (!path.startsWith(base) || /^[^/?#]/.test(inApp)) return '';
	return inApp.startsWith('/') ? inApp : `/${inApp}`;
}

export const mainNavigation: { path: string; label: () => string }[] = [
	// `label` is a function so that it follows the current locale.
	@@nav.items@@
];
