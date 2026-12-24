import { resolve } from '$app/paths';
import { localized } from '#lib/navigation.js';

/** Applied to links that start with a slash in Markdown, so readers stay in their language. */
export const contentHref = (path: string) => resolve(localized(path));
