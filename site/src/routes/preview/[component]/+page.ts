import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import type { Values } from '#explorer/controls.js';
import { entries as all } from '#explorer/entries.js';
import type { EntryGenerator, PageLoad } from './$types';

const demos = import.meta.glob<Component<{ values: Values }>>('/src/explorer/demos/*.svelte', {
	import: 'default'
});

export const entries: EntryGenerator = () => all.map(({ id }) => ({ component: id }));

export const load: PageLoad = async ({ params }) => {
	const entry = all.find(({ id }) => id === params.component);
	const demo = demos[`/src/explorer/demos/${params.component}.svelte`];
	if (!entry || !demo) error(404);
	return { entry, Demo: await demo() };
};
