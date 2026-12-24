import type { JwtPayload } from '@supabase/supabase-js';
import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { localized } from '#lib/navigation.js';
import { extractLocaleFromUrl } from '#lib/paraglide/runtime.js';

export type Claims = JwtPayload;

/** Verifies the session and keeps signed-out visitors away from every route in the `(app)` group. */
export const handleAuth: Handle = async ({ event, resolve }) => {
	event.locals.claims = null;
	if (!building) {
		// getClaims() checks the signature of the token; getSession() would trust the cookie.
		const { data } = await event.locals.supabase.auth.getClaims();
		event.locals.claims = data?.claims ?? null;
	}
	if (!event.route.id?.split('/').includes('(app)')) return resolve(event);

	if (!event.locals.claims) {
		const { pathname, search } = event.url;
		// The query of a form submission names its action, which must not run again after signing in.
		const next = event.request.method === 'GET' ? pathname + search : pathname;
		// The locale is passed on because `getLocale()` works only after the `locale` handler has run.
		const login = localized('/login', extractLocaleFromUrl(event.url));
		redirect(303, `${login}?next=${encodeURIComponent(next)}`);
	}
	const response = await resolve(event);
	response.headers.set('Cache-Control', 'private, no-store');
	return response;
};
