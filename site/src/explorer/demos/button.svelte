<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { Button } from '#generated/lib/components/ui/button/index.js';
	import type { DemoProps } from '../controls.js';
	import type { button } from '../interface.js';

	let { values }: DemoProps<typeof button> = $props();

	const icon = $derived(values.size.startsWith('icon'));
</script>

<div class="text-center">
	<Button
		variant={values.variant}
		size={values.size}
		disabled={values.disabled}
		href={values.href || undefined}
		aria-label={icon ? values.label : undefined}
	>
		{#if icon}<Plus />{:else}{values.label}{/if}
	</Button>
</div>
