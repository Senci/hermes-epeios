<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { children }: { children: Snippet } = $props();

	let room = $state(0);
	let needed = $state(0);
	const scrolls = $derived(needed > room);
</script>

<!-- Only a table that is too wide becomes a stop for the keyboard. -->
<div
	bind:clientWidth={room}
	class="overflow-x-auto focus-visible:ring-3 focus-visible:ring-ring"
	{...scrolls ? { role: 'group', tabindex: 0, 'aria-label': m.table_scrolls() } : {}}
>
	<table bind:offsetWidth={needed}>{@render children()}</table>
</div>
