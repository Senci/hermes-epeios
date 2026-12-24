import { publicPaths, sitemap } from '#lib/sitemap.js';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = ({ url }) =>
	new Response(sitemap(publicPaths, url.origin), {
		headers: { 'content-type': 'application/xml' }
	});
