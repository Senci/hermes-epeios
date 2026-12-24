import { docsNavigation } from '#lib/content/docs.server.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { LayoutServerLoad } from './$types';

export const prerender = true;

export const load: LayoutServerLoad = () => ({
	navigation: docsNavigation(getLocale()).map(({ path, title, children }) => ({
		path,
		title,
		children: children.map((child) => ({ path: child.path, title: child.title }))
	}))
});
