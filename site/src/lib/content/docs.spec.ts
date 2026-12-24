import { describe, expect, it } from 'vitest';
import { baseLocale } from '#lib/paraglide/runtime.js';
import { docsNavigation, docText, listDocs, parseDoc } from './docs.server.js';

describe('documents', () => {
	it('derives locale, slug and path from the file', () => {
		const value = { title: 'Setup', description: 'How to begin', source: 'README.md' };
		expect(parseDoc('/generated/docs/en/guides/setup.md', value)).toMatchObject({
			locale: 'en',
			path: '/docs/guides/setup',
			order: 100
		});
		expect(parseDoc('/generated/docs/de/index.md', value).path).toBe('/docs');
	});

	it('names the file and field when frontmatter is invalid', () => {
		expect(() => parseDoc('/generated/docs/en/a.md', { title: 'A' })).toThrow(
			/a\.md[^]*description/
		);
		expect(() =>
			parseDoc('/generated/docs/en/a.md', { title: 'A', description: 'B', source: 'C', oder: 1 })
		).toThrow(/oder/);
	});

	it('lists each document once and all of them in the navigation', () => {
		const slugs = listDocs(baseLocale).map(({ slug }) => slug);
		expect(slugs).toEqual([...new Set(slugs)]);
		const navigation = docsNavigation(baseLocale).flatMap((group) => [group, ...group.children]);
		expect(navigation).toHaveLength(slugs.length);
	});

	it('has text with linkable sections for each document', async () => {
		for (const doc of listDocs(baseLocale)) {
			const { sections } = await docText(doc);
			expect(sections.filter(({ depth, id }) => depth > 0 && !id)).toEqual([]);
			expect(sections.filter(({ depth }) => depth === 1)).toEqual([]);
		}
	});
});
