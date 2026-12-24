import { createServerClient } from '@supabase/ssr';
import type { Handle } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '$app/env/private';
import type { Database } from '#lib/database.types.js';

// The client loads the session in the background, where nobody can catch an error. Node.js would end
// the server, so a visitor could stop it with a damaged session cookie.
if (!building && !dev) {
	process.on('unhandledRejection', (reason) => console.error('Background task failed:', reason));
}

/** Creates one client per request, because a client holds the session of its user. */
export const handleSupabase: Handle = ({ event, resolve }) => {
	// Prerendering has neither a visitor nor a backend.
	if (building) return resolve(event);
	let marked = false;
	event.locals.supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		cookieOptions: { path: '/', httpOnly: true, sameSite: 'lax', secure: !dev },
		cookies: {
			getAll: () => event.cookies.getAll(),
			// The client also calls this in the background, where an error would end the server.
			setAll(cookies, headers) {
				try {
					for (const { name, value, options } of cookies) event.cookies.set(name, value, options);
					// Keeps CDNs from storing a response that carries a session. One request can change
					// the session twice, but a header can be set only once.
					if (!marked) event.setHeaders(headers);
					marked = true;
				} catch (error) {
					console.error('The session cookies could not be updated:', error);
				}
			}
		}
	});
	return resolve(event);
};
