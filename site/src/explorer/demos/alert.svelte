<script lang="ts">
	import Info from '@lucide/svelte/icons/info';
	import * as Alert from '#generated/lib/components/ui/alert/index.js';
	import { Button } from '#generated/lib/components/ui/button/index.js';
	import type { DemoProps } from '../controls.js';
	import type { alert } from '../interface.js';

	let { values }: DemoProps<typeof alert> = $props();
</script>

<!-- A new alert for each state, so that it is announced as it would be in an app. -->
{#key values}
	<Alert.Root variant={values.variant}>
		{#if values.icon}<Info aria-hidden="true" />{/if}
		<Alert.Title>{values.title}</Alert.Title>
		{#if values.description}<Alert.Description>{values.description}</Alert.Description>{/if}
		{#if values.action}
			<Alert.Action><Button size="xs" variant="outline">Undo</Button></Alert.Action>
		{/if}
	</Alert.Root>
{/key}
