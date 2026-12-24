import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { afterLogin } from '#lib/after-login.js';
import { localized } from '#lib/navigation.js';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { email, newPassword, readForm } from '#lib/server/forms.js';
import type { Actions } from './$types';

// These can reveal that an address is known, so they are logged and look like a success.
const KNOWN_ADDRESS = ['user_already_exists', 'email_exists', 'over_email_send_rate_limit'];

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const { data, errors, values } = await readForm(
			request,
			z.object({ email, password: newPassword })
		);
		if (!data) return fail(400, { email: values.email, errors });

		const { data: created, error } = await locals.supabase.auth.signUp({
			...data,
			// The mail templates choose their language by this.
			options: { data: { locale: getLocale() } }
		});
		if (error?.code === 'weak_password') {
			const errors: Record<string, string[]> = { password: [m.auth_error_password_weak()] };
			return fail(400, { email: values.email, errors });
		}
		if (error) console.error('Sign-up failed:', error.code, error.message);
		if (error && !KNOWN_ADDRESS.includes(error.code ?? '')) {
			return fail(503, { email: values.email, message: m.auth_error_unavailable() });
		}
		// Only when `enable_confirmations` is off.
		if (created.session) redirect(303, localized(afterLogin));
		return { sent: true };
	}
};
