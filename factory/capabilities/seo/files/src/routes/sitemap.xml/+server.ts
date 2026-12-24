import { publicPaths, sitemap } from '#lib/sitemap.js';
import type { RequestHandler } from './$types';
@@seo.prerender@@

export const GET: RequestHandler = ({ url }) =>
	new Response(sitemap(publicPaths, url.origin), {
		headers: { 'content-type': 'application/xml' }
	});
