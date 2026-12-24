import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import type { PageLoad } from './$types';

const documents = import.meta.glob<Component>('/generated/docs/**/*.md', { import: 'default' });

export const load: PageLoad = async ({ data }) => {
	const document = documents[data.doc.file];
	if (!document) error(404);
	return { ...data, Document: await document() };
};
