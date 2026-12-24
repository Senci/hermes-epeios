import type { Handle } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
@@hooks.imports@@
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';

const securityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), geolocation=(), microphone=()');
	return response;
};

const locale: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, async ({ request, locale }) => {
		const response = await resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			}
		);
		// A copy, because the headers of a `fetch()` response that an endpoint passes on are immutable.
		return new Response(response.body, response);
	});

@@hooks.handlers@@
// Order matters: `locale` replaces the request, so handlers that read cookies come before it.
export const handle = sequence(
	// Wraps every response.
	securityHeaders,
	@@hooks.sequence@@
	locale
);
