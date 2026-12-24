import { error as httpError, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';
import { readForm } from '#lib/server/forms.js';
import type { Actions, PageServerLoad } from './$types';

// Queries name no user: the policies in supabase/migrations limit every one to the signed-in user.
export const load: PageServerLoad = async ({ locals }) => {
	const { data: projects, error } = await locals.supabase
		.from('projects')
		.select('id, name')
		.order('created_at', { ascending: false });
	if (error) {
		console.error('Loading projects failed:', error.code, error.message);
		httpError(503, 'Projects are unavailable');
	}
	return { projects };
};

const name = z
	.string()
	.trim()
	.min(1, { error: () => m.projects_error_name() })
	.max(80, { error: () => m.projects_error_name() });

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const { data, errors, values } = await readForm(request, z.object({ name }));
		if (!data) return fail(400, { name: values.name, errors });

		const { error } = await locals.supabase.from('projects').insert(data);
		if (error) {
			console.error('Creating a project failed:', error.code, error.message);
			return fail(503, { name: values.name, message: m.projects_error() });
		}
	},

	delete: async ({ request, locals }) => {
		const { data } = await readForm(request, z.object({ id: z.uuid() }));
		if (!data) return fail(400, { message: m.projects_error() });

		const { error } = await locals.supabase.from('projects').delete().eq('id', data.id);
		if (error) {
			console.error('Deleting a project failed:', error.code, error.message);
			return fail(503, { message: m.projects_error() });
		}
	}
};
