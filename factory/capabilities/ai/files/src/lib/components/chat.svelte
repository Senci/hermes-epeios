<script lang="ts">
	import { Chat } from '@ai-sdk/svelte';
	import { APICallError, DefaultChatTransport } from 'ai';
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { chatLimits } from '#lib/chat-limits.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { m } from '#lib/paraglide/messages.js';

	const id = $props.id();
	const chat = new Chat({ transport: new DefaultChatTransport({ api: resolve('/api/chat') }) });
	let draft = $state('');
	let input = $state<HTMLTextAreaElement | null>(null);
	let end = $state<HTMLElement>();

	const busy = $derived(chat.status === 'submitted' || chat.status === 'streaming');
	const problem = $derived.by(() => {
		if (!chat.error) return null;
		const status = APICallError.isInstance(chat.error) ? chat.error.statusCode : undefined;
		if (status === 413) return { text: m.chat_error_long(), retry: false };
		if (status === 403) return { text: m.chat_error_denied(), retry: false };
		if (status === 503) return { text: m.chat_error_unavailable(), retry: true };
		return { text: m.chat_error(), retry: true };
	});

	function send() {
		const text = draft.trim();
		if (!text || busy) return;
		draft = '';
		void chat.sendMessage({ text });
		input?.focus();
	}

	function onkeydown(event: KeyboardEvent) {
		// While composing, Enter accepts a suggestion of the input method.
		if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
		event.preventDefault();
		send();
	}

	// The button that was pressed disappears, so the focus moves to the message field.
	function then(action: () => unknown) {
		void action();
		input?.focus();
	}

	// Follows the answer, unless the reader has scrolled up.
	$effect.pre(() => {
		if (!chat.messages.length || !chat.status) return;
		const page = document.documentElement;
		if (page.scrollHeight - page.clientHeight - page.scrollTop > 100) return;
		void tick().then(() => end?.scrollIntoView({ block: 'end' }));
	});
</script>

<div class="flex flex-col gap-6">
	<div role="log" aria-live="polite" aria-label={m.chat_log()} aria-busy={busy} class="space-y-6">
		{#each chat.messages as message (message.id)}
			<div class={message.role === 'user' ? 'ms-auto w-fit max-w-[85%]' : 'max-w-prose'}>
				<p class="mb-1 text-xs font-medium text-muted-foreground">
					{message.role === 'user' ? m.chat_you() : m.chat_assistant()}
				</p>
				<div
					class={[
						'wrap-anywhere whitespace-pre-wrap',
						message.role === 'user' && 'rounded-lg bg-muted px-3 py-2'
					]}
				>
					{#each message.parts as part, index (index)}
						{#if part.type === 'text'}{part.text}{/if}
					{/each}
				</div>
			</div>
		{:else}
			<p class="text-muted-foreground">{m.chat_empty()}</p>
		{/each}
		{#if chat.status === 'submitted'}
			<p class="text-sm text-muted-foreground">{m.chat_waiting()}</p>
		{/if}
	</div>

	{#if problem}
		<Alert.Root variant="destructive">
			<Alert.Title>{problem.text}</Alert.Title>
			{#if problem.retry}
				<Button
					variant="outline"
					size="sm"
					class="mt-2 w-fit text-foreground"
					onclick={() => then(() => chat.regenerate())}
				>
					{m.chat_retry()}
				</Button>
			{/if}
		</Alert.Root>
	{/if}

	<form
		class="sticky bottom-0 space-y-2 border-t bg-background py-4"
		onsubmit={(event) => {
			event.preventDefault();
			send();
		}}
	>
		<Label for="{id}-input">{m.chat_input()}</Label>
		<Textarea
			id="{id}-input"
			bind:ref={input}
			bind:value={draft}
			{onkeydown}
			aria-describedby="{id}-hint"
			maxlength={chatLimits.characters}
			class="max-h-48"
		/>
		<div class="flex flex-wrap items-center justify-end gap-2">
			<p id="{id}-hint" class="me-auto text-xs text-muted-foreground">{m.chat_hint()}</p>
			{#if chat.messages.length > 0 && !busy}
				<Button
					variant="ghost"
					onclick={() =>
						then(() => {
							chat.clearError();
							chat.messages = [];
						})}
				>
					{m.chat_new()}
				</Button>
			{/if}
			{#if busy}
				<Button variant="outline" onclick={() => then(() => chat.stop())}>{m.chat_stop()}</Button>
			{:else}
				<Button type="submit">{m.chat_send()}</Button>
			{/if}
		</div>
	</form>
	<div bind:this={end}></div>
</div>
