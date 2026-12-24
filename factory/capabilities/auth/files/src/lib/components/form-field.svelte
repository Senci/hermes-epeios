<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = {
		name: string;
		label: string;
		type?: 'text' | 'email' | 'password';
		value?: string;
		hint?: string;
		/** Messages from the server for this field. */
		errors?: string[];
	} & Pick<HTMLInputAttributes, 'autocomplete' | 'maxlength' | 'minlength' | 'required'>;

	let { label, hint, errors, ...input }: Props = $props();

	const id = $props.id();
	const description = $derived(errors?.[0] ?? hint);
</script>

<div class="grid gap-2">
	<Label for={id}>{label}</Label>
	<Input
		{id}
		aria-invalid={errors ? true : undefined}
		aria-describedby={description ? `${id}-description` : undefined}
		{...input}
	/>
	{#if description}
		<p
			id="{id}-description"
			class={['text-sm', errors ? 'text-destructive' : 'text-muted-foreground']}
		>
			{description}
		</p>
	{/if}
</div>
