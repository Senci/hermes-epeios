import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const prerender = false;

/** Unknown addresses belong to this group, so that their error page has its frame and style. */
export const load: PageLoad = () => error(404);
