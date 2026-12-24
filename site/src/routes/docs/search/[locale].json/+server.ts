import { error, json } from '@sveltejs/kit';
import { docText, listDocs } from '#lib/content/docs.server.js';
import type { SearchEntry } from '#generated/lib/content/search.js';
import { isLocale, locales } from '#lib/paraglide/runtime.js';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => locales.map((locale) => ({ locale }));

export const GET: RequestHandler = async ({ params }) => {
	if (!isLocale(params.locale)) error(404);
	const index = await Promise.all(
		listDocs(params.locale).map(async (doc): Promise<SearchEntry[]> => {
			const { sections } = await docText(doc);
			const { path, locale, title, description } = doc;
			const intro = sections.find(({ depth }) => depth === 0)?.text ?? '';
			return [
				{ path, locale, title, heading: '', text: `${description} ${intro}`.trim() },
				...sections
					.filter(({ depth }) => depth > 0)
					.map(({ heading, id, text }) => ({ path, locale, title, heading, id, text }))
			];
		})
	);
	return json(index.flat());
};
