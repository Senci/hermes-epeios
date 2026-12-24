import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AreaChart from './area-chart.svelte';
// The chart loads this on demand. Vite must know its packages before the test starts.
import './area-chart-plot.svelte';

type Row = { day: Date; sold: number; returned: number };

const props = {
	data: [
		{ day: new Date(2026, 0, 1), sold: 3, returned: 1 },
		{ day: new Date(2026, 0, 2), sold: 5, returned: 0 }
	],
	x: (row: Row) => row.day,
	xLabel: 'Day',
	series: [
		{ label: 'Sold', value: (row: Row) => row.sold },
		{ label: 'Returned', value: (row: Row) => row.returned }
	],
	caption: 'Sales',
	formatX: (value: Date) => `day ${value.getDate()}`,
	formatY: (value: number) => `${value} pcs`
};

it('is a figure named by its caption, with the data as a table', async () => {
	const screen = await render(AreaChart<Row>, props);
	await expect.element(screen.getByRole('figure')).toBeVisible();
	const table = screen.getByRole('table', { name: 'Sales' });
	await expect.element(table.getByRole('row', { name: 'day 2 5 pcs 0 pcs' })).toBeInTheDocument();
});

it('draws equal series on top of each other instead of stacking them', async () => {
	const series = ['Sold', 'Again'].map((label) => ({ label, value: (row: Row) => row.sold }));
	const { container } = await render(AreaChart<Row>, { ...props, series });
	const shapes = () =>
		[...container.querySelectorAll('.lc-area-path')].map((path) => path.getAttribute('d'));
	await expect.poll(shapes).toHaveLength(2);
	expect(shapes()[0]).toBe(shapes()[1]);
});

it('draws one area per series and hides the drawing from screen readers', async () => {
	const { container } = await render(AreaChart<Row>, props);
	await expect.poll(() => container.querySelectorAll('.lc-area-path').length).toBe(2);
	expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
});
