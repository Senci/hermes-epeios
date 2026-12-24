import { error as httpError, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { localized } from '#lib/navigation.js';
import { m } from '#lib/paraglide/messages.js';
import type { Claims } from '#lib/server/auth.js';
import { newPassword, password, readForm } from '#lib/server/forms.js';
import type { Actions, PageServerLoad } from './$types';

/** After following a link from an email, people may set a password without knowing the old one. */
const usedPassword = (claims: Claims | null) =>
	claims?.amr?.some((entry) => (typeof entry === 'string' ? entry : entry.method) === 'password') ??
	true;

export const load: PageServerLoad = ({ locals }) => ({ askCurrent: usedPassword(locals.claims) });

export const actions: Actions = {
	password: async ({ request, locals }) => {
		const { data, errors } = await readForm(
			request,
			z.object({
				current: usedPassword(locals.claims) ? password : password.optional(),
				password: newPassword
			})
		);
		if (!data) return fail(400, { errors });

		const { error } = await locals.supabase.auth.updateUser({
			password: data.password,
			current_password: data.current
		});
		if (!error) return { changed: true };

		const messages: Record<string, Record<string, string[]>> = {
			current_password_invalid: { current: [m.auth_error_password_current()] },
			same_password: { password: [m.auth_error_password_same()] },
			weak_password: { password: [m.auth_error_password_weak()] }
		};
		const known = messages[error.code ?? ''];
		if (known) return fail(400, { errors: known });
		console.error('Password change failed:', error.code, error.message);
		return fail(503, { message: m.auth_error_unavailable() });
	},

	logout: async ({ locals }) => {
		// Ends this session only; other devices stay signed in.
		const { error } = await locals.supabase.auth.signOut({ scope: 'local' });
		if (error) httpError(503, 'Signing out failed');
		redirect(303, localized('/login'));
	}
};
