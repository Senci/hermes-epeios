<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	interface Props {
		/** Opens the menu on narrow screens. */
		label: string;
		menu: Snippet;
		/** Stays visible on narrow screens. */
		above?: Snippet;
		children: Snippet;
	}

	let { label, menu, above, children }: Props = $props();
</script>

<div class="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
	<div class="grid content-start gap-6">
		{@render above?.()}
		<div class="hidden lg:block">{@render menu()}</div>
		<!-- Starts closed again on every page. -->
		{#key page.url.pathname}
			<details class="border-y py-2 lg:hidden">
				<summary class="cursor-pointer py-1 text-sm font-medium">{label}</summary>
				<div class="pt-2">{@render menu()}</div>
			</details>
		{/key}
	</div>
	{@render children()}
</div>
