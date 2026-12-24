import { m } from '#lib/paraglide/messages.js';

export { delocalized, localized } from '#generated/lib/navigation.js';

export const repository = 'https://github.com/Senci/hermes-epeios';

export const mainNavigation: { path: string; label: () => string }[] = [
	// `label` is a function so that it follows the current locale.
	{ path: '/showcase', label: m.nav_showcase },
	{ path: '/docs', label: m.docs_nav },
	{ path: '/components', label: m.nav_components }
];
