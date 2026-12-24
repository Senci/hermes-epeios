import {
	columnFilteringFeature,
	createFilteredRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	filterFn_includesString,
	globalFilteringFeature,
	rowPaginationFeature,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_datetime,
	sortFn_text,
	tableFeatures,
	type ColumnDef,
	type RowData
} from '@tanstack/svelte-table';

// Type only: lets a column ask for right-aligned cells.
const columnMeta: { align?: 'end' } = {};

export const features = tableFeatures({
	columnFilteringFeature,
	globalFilteringFeature,
	rowSortingFeature,
	rowPaginationFeature,
	filteredRowModel: createFilteredRowModel(),
	sortedRowModel: createSortedRowModel(),
	paginatedRowModel: createPaginatedRowModel(),
	filterFns: { includesString: filterFn_includesString },
	sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime, text: sortFn_text },
	columnMeta
});

/** Give every column a `header`; `cell` may return text, `renderSnippet()` or `renderComponent()`. */
export type DataTableColumn<Row extends RowData> = ColumnDef<typeof features, Row>;
