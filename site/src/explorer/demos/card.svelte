<script lang="ts">
	import { Button } from '#generated/lib/components/ui/button/index.js';
	import * as Card from '#generated/lib/components/ui/card/index.js';
	import type { DemoProps } from '../controls.js';
	import type { card } from '../interface.js';

	let { values }: DemoProps<typeof card> = $props();
</script>

<Card.Root size={values.size} class="mx-auto max-w-sm">
	<Card.Header>
		<Card.Title><h2>{values.title}</h2></Card.Title>
		{#if values.description}<Card.Description>{values.description}</Card.Description>{/if}
		{#if values.action}
			<Card.Action><Button size="sm" variant="outline">Change</Button></Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>The last backup finished without errors.</Card.Content>
	{#if values.footer}<Card.Footer>Kept for 30 days</Card.Footer>{/if}
</Card.Root>
