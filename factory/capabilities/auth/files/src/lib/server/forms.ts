import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';

// Messages are functions, so that each request gets them in its own language.
export const email = z.email({ error: () => m.auth_error_email() });
export const password = z.string().min(1, { error: () => m.auth_error_password_missing() });

const length = { error: () => m.auth_error_password_length() };
/** The minimum is also set in supabase/config.toml. Supabase Auth rejects more than 72 characters. */
export const newPassword = z.string().min(8, length).max(72, length);

/** Validates a submitted form. `values` is what was typed, `errors` holds messages by field name. */
export async function readForm<Schema extends z.ZodObject>(request: Request, schema: Schema) {
	const values: Record<string, string> = {};
	for (const [name, value] of await request.formData()) {
		if (typeof value === 'string') values[name] = value;
	}
	const { data, error } = schema.safeParse(values);
	return error
		? { values, errors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined> }
		: { values, data };
}
