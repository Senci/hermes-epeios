import { redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { afterLogin } from '#lib/after-login.js';
import { localized } from '#lib/navigation.js';
import { toLocale } from '#lib/paraglide/runtime.js';
import type { RequestHandler } from './$types';

const link = z.object({ token_hash: z.string().min(1), type: z.enum(['email', 'recovery']) });

/** Target of the links in supabase/templates. */
export const GET: RequestHandler = async ({ locals, url }) => {
	const locale = toLocale(url.searchParams.get('locale'));
	const { data } = link.safeParse(Object.fromEntries(url.searchParams));
	const verified = data && !(await locals.supabase.auth.verifyOtp(data)).error;
	if (!verified) redirect(303, `${localized('/login', locale)}?expired`);
	redirect(303, localized(data.type === 'recovery' ? '/account' : afterLogin, locale));
};

/** Mail scanners probe links with HEAD, which would otherwise run GET and use up the token. */
export const HEAD: RequestHandler = () => new Response();
