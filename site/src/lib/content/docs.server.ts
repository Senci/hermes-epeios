import type { DocumentText } from 'mdsvex';
import { z } from 'zod';
import { baseLocale, type Locale } from '#lib/paraglide/runtime.js';

const frontmatter = z.strictObject({
	title: z.string().min(1),
	description: z.string().min(1),
	/** Position among its siblings; documents with the same number sort by title. */
	order: z.number().default(100),
	/** The file in the repository this document was made from. */
	source: z.string().min(1)
});

export interface Doc extends z.infer<typeof frontmatter> {
	/** Path of the file, the key for its component and text. */
	file: string;
	locale: string;
	slug: string;
	/** Path in the app, without a locale prefix. */
	path: string;
}

export interface DocGroup extends Doc {
	children: Doc[];
}

const metadata = import.meta.glob<unknown>('/generated/docs/**/*.md', {
	query: '?metadata',
	import: 'default',
	eager: true
});
const texts = import.meta.glob<DocumentText>('/generated/docs/**/*.md', {
	query: '?text',
	import: 'default'
});

/** Throws on invalid frontmatter. The search index is built from every document, so that stops the build. */
export function parseDoc(file: string, value: unknown): Doc {
	const result = frontmatter.safeParse(value ?? {});
	if (!result.success) throw new Error(`${file}:\n${z.prettifyError(result.error)}`);
	const [locale = '', ...rest] = file.replace('/generated/docs/', '').replace('.md', '').split('/');
	if (rest.at(-1) === 'index') rest.pop();
	const slug = rest.join('/');
	return { ...result.data, file, locale, slug, path: slug ? `/docs/${slug}` : '/docs' };
}

const docs = Object.entries(metadata).map(([file, value]) => parseDoc(file, value));

/** Every document once: in `locale` if there is such a file, else in the base locale, else in any. */
export function listDocs(locale: Locale): Doc[] {
	const rank = (doc: Doc) => (doc.locale === locale ? 2 : doc.locale === baseLocale ? 1 : 0);
	// A Map keeps the last value of a key, so the best match has to come last.
	const bySlug = new Map(
		docs.toSorted((a, b) => rank(a) - rank(b)).map((doc) => [doc.slug, doc] as const)
	);
	return [...bySlug.values()].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/** Two levels: a folder with an index.md is a group. Documents in other folders stand on their own. */
export function docsNavigation(locale: Locale): DocGroup[] {
	const all = listDocs(locale);
	const slugs = new Set(all.map(({ slug }) => slug));
	return all
		.filter(({ slug }) => !slug.includes('/') || !slugs.has(slug.split('/')[0] ?? ''))
		.map((doc) => ({
			...doc,
			children: doc.slug ? all.filter(({ slug }) => slug.startsWith(`${doc.slug}/`)) : []
		}));
}

export async function docText(doc: Doc): Promise<DocumentText> {
	const load = texts[doc.file];
	if (!load) throw new Error(`No text for ${doc.file}`);
	return load();
}
