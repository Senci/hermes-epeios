import { error } from '@sveltejs/kit';
import { showcase } from '#lib/showcase.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => showcase.map(({ id }) => ({ preset: id }));

export const load: PageLoad = ({ params }) => {
	const app = showcase.find(({ id }) => id === params.preset);
	if (!app) error(404, 'Not found');
	return { app };
};
