import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { email, readForm } from '#lib/server/forms.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const { data, errors, values } = await readForm(request, z.object({ email }));
		if (!data) return fail(400, { email: values.email, errors });

		const { error } = await locals.supabase.auth.resetPasswordForEmail(data.email);
		// The answer is always the same: some errors occur only for addresses that have an account.
		if (error) console.error('Password reset failed:', error.code, error.message);
		return { sent: true };
	}
};
