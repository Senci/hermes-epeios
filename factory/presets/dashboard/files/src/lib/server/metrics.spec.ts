import { expect, it } from 'vitest';
import { loadMetrics, ranges } from './metrics.js';

it.each(ranges)('covers %i days, and the totals match the rows', async (range) => {
	const { current, daily, orders } = await loadMetrics(range);
	expect(daily).toHaveLength(range);
	expect(orders).toHaveLength(current.orders);
	expect(orders.reduce((sum, { total }) => sum + total, 0)).toBeCloseTo(current.revenue);
	expect(daily.reduce((sum, { revenue }) => sum + revenue, 0)).toBeCloseTo(current.revenue);
});
