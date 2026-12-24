<script lang="ts">
	import * as Table from '#generated/lib/components/ui/table/index.js';
	import type { DemoProps } from '../controls.js';
	import type { table } from '../interface.js';

	let { values }: DemoProps<typeof table> = $props();

	const rows = [
		['Monday', '9 to 17', 'Anna'],
		['Wednesday', '9 to 17', 'Jonas'],
		['Friday', '9 to 21', 'Mira']
	];
</script>

<Table.Root>
	<Table.Caption>{values.caption}</Table.Caption>
	<Table.Header>
		<Table.Row>
			<Table.Head scope="col">Day</Table.Head>
			<Table.Head scope="col">Open</Table.Head>
			<Table.Head scope="col">At the counter</Table.Head>
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each rows as [day, hours, person] (day)}
			<Table.Row>
				<Table.Cell>{day}</Table.Cell>
				<Table.Cell>{hours}</Table.Cell>
				<Table.Cell>{person}</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
	{#if values.footer}
		<Table.Footer>
			<Table.Row>
				<Table.Cell>Per week</Table.Cell>
				<Table.Cell colspan={2}>28 hours</Table.Cell>
			</Table.Row>
		</Table.Footer>
	{/if}
</Table.Root>
