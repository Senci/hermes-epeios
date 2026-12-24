import { createServerClient } from '@supabase/ssr';
import type { Handle } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '$app/env/private';
import type { Database } from '#lib/database.types.js';

/** Creates one client per request, because a client holds the session of its user. */
export const handleSupabase: Handle = ({ event, resolve }) => {
	// Prerendering has neither a visitor nor a backend.
	if (building) return resolve(event);
	event.locals.supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		cookieOptions: { path: '/', httpOnly: true, sameSite: 'lax', secure: !dev },
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll(cookies, headers) {
				for (const { name, value, options } of cookies) event.cookies.set(name, value, options);
				// Keeps CDNs from storing a response that carries a session.
				event.setHeaders(headers);
			}
		}
	});
	return resolve(event);
};
