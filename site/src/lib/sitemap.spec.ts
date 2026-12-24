import { describe, expect, it } from 'vitest';
import { pageUrl } from '#generated/lib/page-url.js';
import { baseLocale, locales } from '#lib/paraglide/runtime.js';
import { publicPaths, sitemap } from './sitemap.js';

const origin = 'https://example.org';

describe('sitemap', () => {
	it('lists each page once per locale', () => {
		const xml = sitemap(['/', '/about'], origin);
		const found = [...xml.matchAll(/<loc>(.+?)<\/loc>/g)].map((match) => match[1]);
		const expected = ['/', '/about'].flatMap((path) =>
			locales.map((locale) => pageUrl(path, locale, origin))
		);
		expect(found).toEqual(expected);
	});

	it('names every translation and a default', () => {
		const xml = sitemap(['/about'], origin);
		for (const locale of locales) expect(xml).toContain(`hreflang="${locale}"`);
		expect(xml).toContain(`hreflang="x-default" href="${pageUrl('/about', baseLocale, origin)}"`);
	});

	it('escapes characters that are special in XML', () => {
		expect(sitemap(['/a?b=1&c=2'], origin)).toContain('/a?b=1&amp;c=2</loc>');
	});

	it('uses addresses without a trailing slash, except for the start page', () => {
		const start = `${origin}${import.meta.env.BASE_PATH ?? ''}/`;
		const addresses = locales.map((locale) => pageUrl('/', locale, origin));
		expect(addresses).toContain(start);
		expect(addresses.filter((href) => href !== start && href.endsWith('/'))).toEqual([]);
	});

	it('has no duplicate paths', () => {
		expect(publicPaths).toEqual([...new Set(publicPaths)]);
	});
});
