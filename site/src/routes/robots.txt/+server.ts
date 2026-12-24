import { pageUrl } from '#generated/lib/page-url.js';
import { baseLocale } from '#lib/paraglide/runtime.js';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
	const sitemap = pageUrl('/sitemap.xml', baseLocale, url.origin);
	return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
};
