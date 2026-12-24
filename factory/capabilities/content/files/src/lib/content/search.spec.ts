import { describe, expect, it } from 'vitest';
import { search } from './search.js';

const entries = [
	{ path: '/docs/setup', title: 'Setup', heading: '', text: 'How to begin' },
	{ path: '/docs/setup', title: 'Setup', heading: 'Windows', id: 'windows', text: 'Run it' },
	{ path: '/docs/faq', title: 'Questions', heading: '', text: 'About windows and setup' },
	{ path: '/docs/menu', title: 'Menü', heading: '', text: 'word '.repeat(60) + 'needle at the end' }
].map((entry) => ({ ...entry, locale: 'en' }));
const paths = (query: string) => search(entries, query).map(({ path, id }) => path + (id ?? ''));

describe('search', () => {
	it('ranks headings above text', () => {
		expect(paths('windows')).toEqual(['/docs/setupwindows', '/docs/faq']);
	});

	it('needs every word, and takes the title of the document into account', () => {
		expect(paths('setup windows')).toEqual(['/docs/setupwindows', '/docs/faq']);
		expect(paths('setup linux')).toEqual([]);
	});

	it('does not list the sections of a document for its title alone', () => {
		expect(paths('setup')).toEqual(['/docs/setup', '/docs/faq']);
	});

	it('ignores case and accents', () => {
		expect(paths('MENU')).toEqual(['/docs/menu']);
	});

	it('shows the text around the match', () => {
		expect(search(entries, 'needle')[0]?.excerpt).toMatch(/^… .*needle at the end$/);
	});

	it('finds nothing for an empty query', () => {
		expect(paths('  ')).toEqual([]);
	});
});
