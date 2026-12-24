import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { m } from '#lib/paraglide/messages.js';
import DataTable from './data-table.svelte';
import type { DataTableColumn } from './data-table.js';

type City = { name: string; people: number };

const data: City[] = [
	{ name: 'Bremen', people: 577 },
	{ name: 'Aachen', people: 252 },
	{ name: 'Celle', people: 69 }
];
const columns: DataTableColumn<City>[] = [
	{ accessorKey: 'name', header: 'Name' },
	{ accessorKey: 'people', header: 'People', meta: { align: 'end' } }
];

async function setup(pageSize?: number, rows = data) {
	const screen = await render(DataTable<City>, {
		data: rows,
		columns,
		caption: 'Cities',
		pageSize
	});
	const names = () =>
		[...screen.container.querySelectorAll('tbody td:first-child')].map((cell) =>
			cell.textContent.trim()
		);
	return { screen, names };
}

it('sorts by a column and says so', async () => {
	const { screen, names } = await setup();
	const header = screen.getByRole('columnheader', { name: 'Name' });
	await expect.element(header).not.toHaveAttribute('aria-sort');

	await header.getByRole('button').click();
	await expect.element(header).toHaveAttribute('aria-sort', 'ascending');
	expect(names()).toEqual(['Aachen', 'Bremen', 'Celle']);

	await header.getByRole('button').click();
	await expect.element(header).toHaveAttribute('aria-sort', 'descending');
	expect(names()).toEqual(['Celle', 'Bremen', 'Aachen']);
});

it('filters all columns and shows when nothing matches', async () => {
	const { screen, names } = await setup();
	const filter = screen.getByLabelText(m.table_filter());

	await filter.fill('aach');
	await expect.poll(names).toEqual(['Aachen']);
	await filter.fill('577');
	await expect.poll(names).toEqual(['Bremen']);
	await filter.fill('nowhere');
	await expect.element(screen.getByText(m.table_empty())).toBeVisible();
});

it('pages through the rows, announces the page and returns to the first one on a search', async () => {
	const { screen, names } = await setup(2);
	const status = screen.getByRole('status');
	await expect.element(status).toHaveTextContent(m.table_status({ page: 1, pages: 2, rows: 3 }));
	await expect.element(screen.getByRole('button', { name: m.table_previous() })).toBeDisabled();

	await screen.getByRole('button', { name: m.table_next() }).click();
	await expect.element(status).toHaveTextContent(m.table_status({ page: 2, pages: 2, rows: 3 }));
	expect(names()).toEqual(['Celle']);
	await expect.element(screen.getByRole('button', { name: m.table_next() })).toBeDisabled();

	await screen.getByLabelText(m.table_filter()).fill('b');
	await expect.poll(names).toEqual(['Bremen']);
});

it('names the table and follows new data', async () => {
	const { screen, names } = await setup(10, []);
	await expect.element(screen.getByRole('table', { name: 'Cities' })).toBeVisible();
	await screen.rerender({ data });
	await expect.poll(names).toHaveLength(3);
});
