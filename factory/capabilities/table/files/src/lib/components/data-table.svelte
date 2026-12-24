<script lang="ts" generics="Row extends RowData">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import ArrowUpDown from '@lucide/svelte/icons/arrow-up-down';
	import { createTable, FlexRender, type RowData } from '@tanstack/svelte-table';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { features, type DataTableColumn } from './data-table.js';

	type Props = {
		data: Row[];
		columns: DataTableColumn<Row>[];
		caption: string;
		pageSize?: number;
	};

	let { data, columns, caption, pageSize = 10 }: Props = $props();

	const id = $props.id();
	const table = createTable({
		features,
		get columns() {
			return columns;
		},
		get data() {
			return data;
		},
		// Only the starting value: afterwards the table owns its page size.
		initialState: { pagination: { pageIndex: 0, pageSize: (() => pageSize)() } },
		globalFilterFn: 'includesString'
	});

	const rows = $derived(table.getRowModel().rows);
	const pagination = $derived(table.atoms.pagination.get());
	const ariaSort = { asc: 'ascending', desc: 'descending' } as const;
</script>

<div class="space-y-4">
	<div class="max-w-xs space-y-2">
		<Label for="{id}-filter">{m.table_filter()}</Label>
		<Input
			id="{id}-filter"
			type="search"
			autocomplete="off"
			oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
				table.setGlobalFilter(event.currentTarget.value)}
		/>
	</div>

	<Table.Root>
		<Table.Caption class="sr-only">{caption}</Table.Caption>
		<Table.Header>
			{#each table.getHeaderGroups() as group (group.id)}
				<Table.Row>
					{#each group.headers as header (header.id)}
						{const sorted = $derived(header.column.getIsSorted())}
						{const end = $derived(header.column.columnDef.meta?.align === 'end')}
						<Table.Head
							scope="col"
							class={end ? 'text-end' : undefined}
							aria-sort={sorted ? ariaSort[sorted] : undefined}
						>
							{#if header.isPlaceholder}
								<!-- Nothing to label. -->
							{:else if header.column.getCanSort()}
								<Button
									variant="ghost"
									size="sm"
									class={end ? '-me-2.5' : '-ms-2.5'}
									onclick={header.column.getToggleSortingHandler()}
								>
									<FlexRender {header} />
									{#if sorted === 'asc'}
										<ArrowUp aria-hidden="true" />
									{:else if sorted === 'desc'}
										<ArrowDown aria-hidden="true" />
									{:else}
										<ArrowUpDown aria-hidden="true" class="text-muted-foreground" />
									{/if}
								</Button>
							{:else}
								<FlexRender {header} />
							{/if}
						</Table.Head>
					{/each}
				</Table.Row>
			{/each}
		</Table.Header>
		<Table.Body>
			{#each rows as row (row.id)}
				<Table.Row>
					{#each row.getAllCells() as cell (cell.id)}
						<Table.Cell
							class={cell.column.columnDef.meta?.align === 'end'
								? 'text-end tabular-nums'
								: undefined}
						>
							<FlexRender {cell} />
						</Table.Cell>
					{/each}
				</Table.Row>
			{:else}
				<Table.Row>
					<Table.Cell colspan={columns.length} class="h-24 text-center text-muted-foreground">
						{m.table_empty()}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>

	<div class="flex flex-wrap items-center justify-between gap-2">
		<p role="status" class="text-sm text-muted-foreground">
			{m.table_status({
				page: pagination.pageIndex + 1,
				pages: Math.max(table.getPageCount(), 1),
				rows: table.getRowCount()
			})}
		</p>
		<nav aria-label={m.table_pagination({ caption })} class="flex gap-2">
			<Button
				variant="outline"
				disabled={!table.getCanPreviousPage()}
				onclick={() => table.previousPage()}
			>
				{m.table_previous()}
			</Button>
			<Button variant="outline" disabled={!table.getCanNextPage()} onclick={() => table.nextPage()}>
				{m.table_next()}
			</Button>
		</nav>
	</div>
</div>
