import { error } from '@sveltejs/kit';
import { docText, listDocs } from '#lib/content/docs.server.js';
import { baseLocale, getLocale } from '#lib/paraglide/runtime.js';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => listDocs(baseLocale).map(({ slug }) => ({ slug }));

export const load: PageServerLoad = async ({ params }) => {
	const doc = listDocs(getLocale()).find(({ slug }) => slug === params.slug);
	if (!doc) error(404);
	const { sections } = await docText(doc);
	return {
		doc,
		toc: sections.flatMap(({ id, heading, depth }) =>
			id && (depth === 2 || depth === 3) ? [{ id, heading, depth }] : []
		)
	};
};
