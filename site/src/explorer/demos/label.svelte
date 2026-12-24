<script lang="ts">
	import { Input } from '#generated/lib/components/ui/input/index.js';
	import { Label } from '#generated/lib/components/ui/label/index.js';
	import type { DemoProps } from '../controls.js';
	import type { label } from '../interface.js';

	let { values }: DemoProps<typeof label> = $props();
</script>

<div class="group mx-auto grid max-w-sm gap-2" data-disabled={values.disabled}>
	<Label for="name">{values.text}</Label>
	<Input id="name" disabled={values.disabled} />
</div>
