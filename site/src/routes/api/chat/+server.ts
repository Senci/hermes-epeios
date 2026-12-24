import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const prerender = false;

/** The chat component only compiles in a project with this address. In the preview the demo answers in its place. */
export const POST: RequestHandler = () => error(501);
