import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { localized } from '#lib/navigation.js';

export const GET = () => redirect(307, resolve(localized('/dashboard')));
