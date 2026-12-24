<script lang="ts">
	import { Input } from '#generated/lib/components/ui/input/index.js';
	import { Label } from '#generated/lib/components/ui/label/index.js';
	import type { DemoProps } from '../controls.js';
	import type { input } from '../interface.js';

	let { values }: DemoProps<typeof input> = $props();
</script>

<div class="mx-auto grid max-w-sm gap-2">
	<Label for="field">Label</Label>
	<!-- The browser refuses to change the type of a field that has a value. -->
	{#key values.type}
		<Input
			id="field"
			type={values.type}
			placeholder={values.placeholder || undefined}
			disabled={values.disabled}
			aria-invalid={values.invalid || undefined}
		/>
	{/key}
</div>
