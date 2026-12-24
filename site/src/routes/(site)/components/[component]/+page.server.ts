import { error } from '@sveltejs/kit';
import { create_highlight, load_default_languages } from 'mdsvex/highlight';
import { entries as all } from '#explorer/entries.js';
import { facts } from '#lib/facts.server.js';
import type { EntryGenerator, PageServerLoad } from './$types';

const highlighter = create_highlight({
	languages: await load_default_languages(),
	annotations: false
});

function highlight(code: string): string {
	const context = { filename: undefined, unknown_language() {}, warn() {} };
	const block = highlighter.block(code, 'svelte', '', context);
	if (!block) throw new Error('Svelte is not among the languages of the highlighter.');
	return block.body;
}

export const entries: EntryGenerator = () => all.map(({ id }) => ({ component: id }));

export const load: PageServerLoad = ({ params }) => {
	const component = facts.find(({ id }) => id === params.component);
	if (!component) error(404);
	return {
		id: component.id,
		module: component.module,
		kind: component.kind,
		files: component.files.map(({ code, path, ...file }) => ({
			...file,
			name: path.split('/').at(-1) ?? path,
			html: highlight(code)
		}))
	};
};
