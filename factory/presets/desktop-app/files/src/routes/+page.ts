import { loadNote } from '#lib/desktop.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({ note: await loadNote() });
