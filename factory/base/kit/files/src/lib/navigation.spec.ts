import { describe, expect, it } from 'vitest';
import { address, delocalized, localized } from './navigation.js';
import { locales } from './paraglide/runtime.js';

const paths = ['/', '/docs', '/docs/a?page=2#list', '/?page=2'];

describe('addresses', () => {
	it.each(locales)('lead back to the path they were made from: %s', (locale) => {
		expect(paths.map((path) => delocalized(address(path, locale)))).toEqual(paths);
	});

	it.each(locales)('have no trailing slash that the server would remove: %s', (locale) => {
		const starts = paths.map((path) => localized(path, locale));
		expect(starts.filter((path) => /[^/?#]\/(?=$|[?#])/.test(path))).toEqual([]);
	});

	const base = import.meta.env.BASE_PATH as string | undefined;
	it.runIf(base)('do not include those of other apps on the same host', () => {
		expect(['/', '/docs', '/de/docs', `${base}x/docs`].map(delocalized)).toEqual(['', '', '', '']);
	});
});
