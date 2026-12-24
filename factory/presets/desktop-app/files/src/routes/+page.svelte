<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { saveNote } from '#lib/desktop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Typing overrides the loaded text until the page loads again.
	let text = $derived(data.note);
	let status = $state('');

	async function save(event: SubmitEvent) {
		event.preventDefault();
		try {
			await saveNote(text);
			status = m.note_saved();
		} catch {
			status = m.note_error();
		}
	}
</script>

<svelte:head><title>{m.note_title()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.note_title()}</h1>
<form onsubmit={save} class="mt-6 grid max-w-2xl gap-3">
	<Label for="note">{m.note_label()}</Label>
	<textarea
		id="note"
		bind:value={text}
		oninput={() => (status = '')}
		rows="12"
		aria-describedby="note-hint"
		class="w-full rounded-lg border border-input bg-transparent px-3 py-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
	></textarea>
	<p id="note-hint" class="text-sm text-muted-foreground">{m.note_hint()}</p>
	<div class="flex items-center gap-3">
		<Button type="submit">{m.note_save()}</Button>
		<p role="status" class="text-sm">{status}</p>
	</div>
</form>
