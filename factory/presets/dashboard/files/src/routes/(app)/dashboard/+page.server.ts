import { loadMetrics, ranges } from '#lib/server/metrics.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const wanted = Number(url.searchParams.get('days'));
	const range = ranges.find((days) => days === wanted) ?? 30;
	return { range, ranges, ...(await loadMetrics(range)) };
};
