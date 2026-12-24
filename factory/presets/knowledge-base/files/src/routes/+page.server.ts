import { docsNavigation } from '#lib/content/docs.server.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	topics: docsNavigation(getLocale())
		.filter(({ slug }) => slug)
		.map(({ path, title, description, locale, children }) => ({
			path,
			title,
			description,
			locale,
			articles: children.map((child) => ({ path: child.path, title: child.title }))
		}))
});
