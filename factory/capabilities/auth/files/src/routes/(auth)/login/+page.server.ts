import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { afterLogin } from '#lib/after-login.js';
import { localized } from '#lib/navigation.js';
import { m } from '#lib/paraglide/messages.js';
import { deLocalizeHref } from '#lib/paraglide/runtime.js';
import { email, password, readForm } from '#lib/server/forms.js';
import { safeNext } from '#lib/server/safe-next.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		const { data, errors, values } = await readForm(request, z.object({ email, password }));
		if (!data) return fail(400, { email: values.email, errors });

		const { error } = await locals.supabase.auth.signInWithPassword(data);
		if (error) {
			const rejected = error.status === 400;
			// One message for every reason: it must not reveal whether the account exists.
			const message = rejected ? m.auth_error_login() : m.auth_error_unavailable();
			return fail(rejected ? 400 : 503, { email: values.email, message });
		}
		const asked = safeNext(url.searchParams.get('next'));
		// The language of this page may have changed since `next` was set. Checked again, because
		// removing the prefix from `/de//host` leaves the address of another site.
		const next = safeNext(asked && deLocalizeHref(asked));
		redirect(303, localized(next ?? afterLogin));
	}
};
