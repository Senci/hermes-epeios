import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, posix } from 'node:path';

export const REPOSITORY = 'https://github.com/Senci/hermes-epeios';
const SECTIONS = ['tutorial', 'how-to', 'reference', 'explanation'];
const LINK = /\]\((?![a-z]+:|#)([^)#\s]+)(#[^)]*)?\)/g;

/** Runs `change` on everything outside fenced code blocks. */
const outsideCode = (text, change) =>
	text
		.split(/(^```[^]*?^```$)/m)
		.map((part) => (part.startsWith('```') ? part : change(part)))
		.join('');

const plain = (markdown) =>
	markdown
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/[`*]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

/** Address in the site, or null for files that are only on GitHub. */
export function pagePath(file) {
	const [root, section] = file.split('/');
	if (root !== 'docs' || !SECTIONS.includes(section) || !file.endsWith('.md')) return null;
	return `/${file.replace(/(\/README)?\.md$/, '')}`;
}

/** Links between documents become pages; other files of the repository open on GitHub. */
export function rewriteLinks(markdown, file) {
	return outsideCode(markdown, (text) =>
		text
			.replace(LINK, (_, target, hash = '') => {
				const path = posix.join(posix.dirname(file), target);
				return `](${pagePath(path) ?? `${REPOSITORY}/blob/main/${path}`}${hash})`;
			})
			// Documents are compiled to Svelte, where <https://...> would open an element.
			.replace(/<(https?:\/\/[^>\s]+)>/g, '[$1]($1)')
	);
}

/** Files in the order in which an overview links to them. */
const linked = (markdown, file) =>
	[...markdown.matchAll(LINK)].map(([, target]) => posix.join(posix.dirname(file), target));

/** The documents have no frontmatter. Title, description and order come from the text and from the overviews. */
export function describe(file, markdown, { purpose, order, section }) {
	const [, title, body] = /^# (.+)\n([^]*)$/.exec(markdown) ?? [];
	if (!title) throw new Error(`${file}: must start with a "# " heading.`);
	const description = purpose
		? `Read this when you want to ${purpose}.`
		: `${section}: ${plain(title)}.`;
	return { title: plain(title), description, order, source: file, body };
}

const toDocument = ({ body, ...metadata }) => {
	const lines = Object.entries(metadata).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
	return `---\n${lines.join('\n')}\n---\n\n${rewriteLinks(body, metadata.source).trim()}\n`;
};

/** All pages below /docs as Markdown with frontmatter, by path below the folder of the language. */
export function collectDocs(repository) {
	const read = (file) => readFileSync(join(repository, file), 'utf8');
	const overview = /^## Documentation\n([^]*?)(?=^## |(?![^]))/m.exec(read('README.md'))?.[1];
	if (!overview) throw new Error('README.md: the section "Documentation" is missing.');
	const purposes = new Map(
		[...overview.matchAll(/^\| \[.+?\]\((.+?)\) \| (.+?) \|$/gm)].map(([, file, text]) => [
			file,
			plain(text)
		])
	);

	const pages = new Map();
	const add = (page) => {
		const name = page.source === 'README.md' ? 'index.md' : page.source.replace('docs/', '');
		pages.set(name.replace('README.md', 'index.md'), toDocument(page));
	};
	add({
		title: 'Documentation',
		description: 'Tutorial, how-to guides, reference and explanation for Epeios.',
		order: 0,
		source: 'README.md',
		body: overview
	});
	for (const section of SECTIONS) {
		const index = `docs/${section}/README.md`;
		const hasIndex = existsSync(join(repository, index));
		const known = [...purposes.keys(), ...(hasIndex ? linked(read(index), index) : [])];
		const name = hasIndex ? /^# (.+)/.exec(read(index))?.[1] : 'Epeios';
		for (const entry of readdirSync(join(repository, 'docs', section)).sort()) {
			const file = `docs/${section}/${basename(entry)}`;
			if (!pagePath(file)) continue;
			const position = known.indexOf(file);
			if (position < 0) throw new Error(`${file}: no overview links to it.`);
			const purpose = purposes.get(file);
			add(describe(file, read(file), { purpose, order: position + 1, section: name }));
		}
	}
	return pages;
}
