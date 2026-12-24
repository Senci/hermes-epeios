import { localizeHref, type Locale } from '#lib/paraglide/runtime.js';

/** Public address of a page. `localizeHref` turns "/" into "/de/", which only redirects to "/de". */
export function pageUrl(path: string, locale: Locale, origin: string): string {
	const url = new URL(localizeHref(path, { locale }), origin);
	url.pathname = url.pathname.replace(/\/$/, '');
	return url.href;
}
