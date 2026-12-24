export interface SearchEntry {
	path: string;
	/** Language of the text, which is another one for untranslated documents. */
	locale: string;
	title: string;
	/** Empty for the document itself, which comes before its sections. */
	heading: string;
	id?: string;
	text: string;
}

export interface SearchResult extends SearchEntry {
	excerpt: string;
}

const EXCERPT_LENGTH = 140;

/** Lower case without accents, so "uber" finds "Über". */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function excerpt(text: string, term: string): string {
	const start = Math.max(0, text.lastIndexOf(' ', fold(text).indexOf(term) - 40) + 1);
	const part = text.slice(start, start + EXCERPT_LENGTH);
	const cut = start + part.length < text.length;
	return (start > 0 ? '… ' : '') + (cut ? part.replace(/\s+\S*$/, ' …') : part);
}

/** Entries that contain every word of the query, those with matches in headings first. */
export function search(entries: SearchEntry[], query: string): SearchResult[] {
	const terms = fold(query).split(/\s+/).filter(Boolean);
	if (terms.length === 0) return [];
	return entries
		.map((entry) => {
			const title = fold(entry.title);
			const own = fold(entry.heading || entry.title);
			const text = fold(entry.text);
			const matches = terms.every((term) => [title, own, text].some((part) => part.includes(term)));
			// A section must match by itself: the title alone would list every section of the document.
			const score = terms.reduce(
				(sum, term) => sum + (own.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0),
				0
			);
			return { entry, score: matches ? score : 0 };
		})
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score)
		.map(({ entry }) => ({
			...entry,
			excerpt: excerpt(entry.text, terms.find((term) => fold(entry.text).includes(term)) ?? '')
		}));
}
