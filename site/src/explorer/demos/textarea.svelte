<script lang="ts">
	import { Label } from '#generated/lib/components/ui/label/index.js';
	import { Textarea } from '#generated/lib/components/ui/textarea/index.js';
	import type { DemoProps } from '../controls.js';
	import type { textarea } from '../interface.js';

	let { values }: DemoProps<typeof textarea> = $props();

	let value = $derived(values.value);
</script>

<div class="mx-auto grid max-w-sm gap-2">
	<Label for="note">Note</Label>
	<Textarea
		id="note"
		bind:value
		placeholder={values.placeholder || undefined}
		disabled={values.disabled}
		aria-invalid={values.invalid || undefined}
	/>
</div>
