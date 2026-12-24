<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { parseHex } from '#lib/contrast.js';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		label: string;
		/** What was typed, valid or not. */
		value: string;
		oninput: () => void;
	}

	let { label, value = $bindable(), oninput }: Props = $props();

	const id = $props.id();
	const color = $derived(parseHex(value));
</script>

<fieldset>
	<legend class="mb-2 text-sm font-medium">{label}</legend>
	<div class="flex gap-2">
		<input
			type="color"
			aria-label={m.tool_picker({ label })}
			bind:value={() => color ?? '#000000', (picked) => (value = picked)}
			{oninput}
			class="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-1 focus-visible:ring-3 focus-visible:ring-ring"
		/>
		<Input
			aria-label={m.tool_hex({ label })}
			aria-invalid={!color}
			aria-describedby={color ? undefined : id}
			autocomplete="off"
			spellcheck="false"
			bind:value
			{oninput}
			class="h-11 font-mono"
		/>
	</div>
	{#if !color}
		<p {id} class="mt-2 text-sm text-destructive">{m.tool_invalid()}</p>
	{/if}
</fieldset>
