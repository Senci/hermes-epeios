import { docsNavigation } from '#lib/content/docs.server.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { LayoutServerLoad } from './$types';

@@docs.prerender@@

export const load: LayoutServerLoad = () => ({
	navigation: docsNavigation(getLocale()).map(({ path, locale, title, children }) => ({
		path,
		locale,
		title,
		children: children.map(({ path, locale, title }) => ({ path, locale, title }))
	}))
});
