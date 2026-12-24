<script lang="ts">
	import type { DataTableColumn } from '#generated/lib/components/data-table.js';
	import DataTable from '#generated/lib/components/data-table.svelte';
	import type { DemoProps } from '../controls.js';
	import type { dataTable } from '../blocks.js';

	let { values }: DemoProps<typeof dataTable> = $props();

	interface Moon {
		name: string;
		planet: string;
		radius: number;
	}

	// Mean radii in kilometres, rounded.
	const moons: Moon[] = [
		{ name: 'Moon', planet: 'Earth', radius: 1737 },
		{ name: 'Io', planet: 'Jupiter', radius: 1822 },
		{ name: 'Europa', planet: 'Jupiter', radius: 1561 },
		{ name: 'Ganymede', planet: 'Jupiter', radius: 2634 },
		{ name: 'Callisto', planet: 'Jupiter', radius: 2410 },
		{ name: 'Tethys', planet: 'Saturn', radius: 531 },
		{ name: 'Dione', planet: 'Saturn', radius: 561 },
		{ name: 'Rhea', planet: 'Saturn', radius: 764 },
		{ name: 'Titan', planet: 'Saturn', radius: 2575 },
		{ name: 'Iapetus', planet: 'Saturn', radius: 735 },
		{ name: 'Titania', planet: 'Uranus', radius: 789 },
		{ name: 'Oberon', planet: 'Uranus', radius: 761 },
		{ name: 'Triton', planet: 'Neptune', radius: 1353 }
	];
	const columns: DataTableColumn<Moon>[] = [
		{ accessorKey: 'name', header: 'Name' },
		{ accessorKey: 'planet', header: 'Planet' },
		{ accessorKey: 'radius', header: 'Radius (km)', meta: { align: 'end' } }
	];
</script>

<!-- The table takes its page size only at the start. -->
{#key values.pageSize}
	<DataTable
		data={values.empty ? [] : moons}
		{columns}
		caption={values.caption}
		pageSize={values.pageSize}
	/>
{/key}
