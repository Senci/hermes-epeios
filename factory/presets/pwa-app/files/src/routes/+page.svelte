<script lang="ts">
	import Trash from '@lucide/svelte/icons/trash-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { db, requestPersistence } from '#lib/db.js';
	import { live } from '#lib/live.svelte.js';
	import { m } from '#lib/paraglide/messages.js';

	const items = live(() => db.items.orderBy('createdAt').toArray());
	const open = $derived(items.current?.filter(({ done }) => !done).length ?? 0);

	let text = $state('');
	let failed = $state(false);
	let input = $state<HTMLInputElement | null>(null);

	async function save(change: () => PromiseLike<unknown>) {
		try {
			await change();
			failed = false;
		} catch {
			failed = true;
		}
		return !failed;
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const entry = { text: text.trim(), done: false, createdAt: new Date() };
		if (!entry.text || !(await save(() => db.items.add(entry)))) return;
		text = '';
		await requestPersistence();
	}

	async function remove(id: number) {
		await save(() => db.items.delete(id));
		// The focused button is gone, so keyboard users continue at the form.
		input?.focus();
	}
</script>

<svelte:head>
	<title>{m.app_name()}</title>
	<meta name="description" content={m.list_text()} />
</svelte:head>

<div class="mx-auto max-w-xl">
	<h1 class="text-3xl font-semibold tracking-tight">{m.list_title()}</h1>
	<p class="mt-2 text-muted-foreground">{m.list_text()}</p>

	<form onsubmit={add} class="mt-8">
		<Label for="entry" class="mb-2">{m.list_new()}</Label>
		<div class="flex gap-2">
			<Input
				id="entry"
				autocomplete="off"
				maxlength={200}
				required
				bind:value={text}
				bind:ref={input}
				class="h-11"
			/>
			<Button type="submit" class="h-11 px-4">{m.list_add()}</Button>
		</div>
	</form>

	{#if items.error || failed}
		<p role="alert" class="mt-4 text-sm text-destructive">
			{items.error ? m.list_unavailable() : m.list_failed()}
		</p>
	{/if}

	{#if items.current?.length}
		<ul aria-label={m.list_entries()} class="mt-6 divide-y border-y">
			{#each items.current as item (item.id)}
				<li class="flex items-center gap-2">
					<label class="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
						<input
							type="checkbox"
							checked={item.done}
							onchange={(event) => {
								const done = event.currentTarget.checked;
								return save(() => db.items.update(item.id, { done }));
							}}
							class="size-5 shrink-0 accent-primary focus-visible:ring-3 focus-visible:ring-ring"
						/>
						<span class={['wrap-anywhere', item.done && 'text-muted-foreground line-through']}>
							{item.text}
						</span>
					</label>
					<Button
						variant="ghost"
						class="size-11"
						aria-label={m.list_delete({ text: item.text })}
						onclick={() => remove(item.id)}
					>
						<Trash aria-hidden="true" />
					</Button>
				</li>
			{/each}
		</ul>
	{:else if !items.error}
		<p class="mt-6 border-y py-6 text-muted-foreground">
			{items.current ? m.list_empty() : m.list_loading()}
		</p>
	{/if}
	<p aria-live="polite" class="mt-3 text-sm text-muted-foreground tabular-nums">
		{#if items.current?.length}{m.list_open({ count: open })}{/if}
	</p>
</div>
