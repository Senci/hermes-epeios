<script lang="ts">
	import { renderSnippet } from '@tanstack/svelte-table';
	import type { DataTableColumn } from '#lib/components/data-table.js';
	import DataTable from '#lib/components/data-table.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { formatCurrency, formatDate, toDate } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageData } from './$types';

	type Order = PageData['orders'][number];
	let { orders }: { orders: Order[] } = $props();

	const labels = { paid: m.order_paid, open: m.order_open, refunded: m.order_refunded };
	const variants = { paid: 'secondary', open: 'outline', refunded: 'destructive' } as const;

	const columns: DataTableColumn<Order>[] = [
		{ accessorKey: 'id', header: m.order_id() },
		{
			accessorKey: 'day',
			header: m.order_date(),
			cell: ({ row }) => formatDate(toDate(row.original.day))
		},
		{ accessorKey: 'customer', header: m.order_customer() },
		{
			// The label instead of the key, so that the search finds what the reader sees.
			id: 'status',
			accessorFn: ({ status }) => labels[status](),
			header: m.order_status(),
			cell: ({ row }) => renderSnippet(status, row.original)
		},
		{
			accessorKey: 'total',
			header: m.order_total(),
			cell: ({ row }) => formatCurrency(row.original.total),
			meta: { align: 'end' }
		}
	];
</script>

{#snippet status(order: Order)}
	<Badge variant={variants[order.status]}>{labels[order.status]()}</Badge>
{/snippet}

<DataTable data={orders} {columns} caption={m.dashboard_latest()} />
