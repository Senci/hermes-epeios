<script lang="ts">
	import ColorField from '#generated/lib/components/color-field.svelte';
	import type { DemoProps } from '../controls.js';
	import type { colorField } from '../blocks.js';

	let { values }: DemoProps<typeof colorField> = $props();

	let value = $derived(values.value);
</script>

<div class="mx-auto max-w-sm">
	<ColorField label={values.label} bind:value oninput={() => {}} />
</div>
