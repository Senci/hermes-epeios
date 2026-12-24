import { listDocs } from '#lib/content/docs.server.js';
import { baseLocale, locales, type Locale } from '#lib/paraglide/runtime.js';
import { entries } from '#explorer/entries.js';
import { pageUrl } from '#generated/lib/page-url.js';
import { showcase } from '#lib/showcase.js';

export const publicPaths: string[] = [
	// Add every page search engines should find, without a locale prefix.
	...listDocs(baseLocale).map(({ path }) => path),
	'/',
	'/showcase',
	...showcase.map(({ id }) => `/showcase/${id}`),
	'/components',
	...entries.map(({ id }) => `/components/${id}`)
];

const escapeXml = (text: string) =>
	text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** One entry per page and locale, each naming all its translations. */
export function sitemap(paths: string[], origin: string): string {
	const entries = paths.flatMap((path) => {
		const url = (locale: Locale) => escapeXml(pageUrl(path, locale, origin));
		const alternate = (hreflang: string, href: string) =>
			`<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;
		const alternates = [
			...locales.map((locale) => alternate(locale, url(locale))),
			alternate('x-default', url(baseLocale))
		].join('');
		return locales.map((locale) => `<url><loc>${url(locale)}</loc>${alternates}</url>`);
	});
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...entries,
		'</urlset>',
		''
	].join('\n');
}
