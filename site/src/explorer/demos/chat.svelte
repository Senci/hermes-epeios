<script lang="ts">
	import Chat from '#generated/lib/components/chat.svelte';
	import type { DemoProps } from '../controls.js';
	import type { chat } from '../blocks.js';

	let { values }: DemoProps<typeof chat> = $props();

	const status = { stream: 200, failure: 500, denied: 403, 'too long': 413, 'not set up': 503 };
	const answer =
		'This text comes from the preview, not from a language model. It arrives in small pieces, as a real answer would, so you can try Stop and scroll while it is written.';

	/** The event stream the endpoint of a generated project sends. */
	function stream(signal?: AbortSignal | null) {
		const parts = [
			{ type: 'start' },
			{ type: 'text-start', id: '1' },
			...(answer.match(/\S+\s*/g) ?? []).map((delta) => ({ type: 'text-delta', id: '1', delta })),
			{ type: 'text-end', id: '1' },
			{ type: 'finish' }
		];
		const encoder = new TextEncoder();
		const body = new ReadableStream<Uint8Array>({
			async pull(controller) {
				await new Promise((resolve) => setTimeout(resolve, 70));
				if (signal?.aborted) return controller.error(signal.reason);
				const part = parts.shift();
				if (part) controller.enqueue(encoder.encode(`data: ${JSON.stringify(part)}\n\n`));
				else controller.close();
			}
		});
		return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
	}

	$effect(() => {
		const original = window.fetch.bind(window);
		window.fetch = async (input, init) => {
			const url = input instanceof Request ? input.url : String(input);
			if (!url.endsWith('/api/chat')) return original(input, init);
			await new Promise((resolve) => setTimeout(resolve, 600));
			init?.signal?.throwIfAborted();
			const code = status[values.answer];
			return code === 200 ? stream(init?.signal) : new Response(null, { status: code });
		};
		return () => (window.fetch = original);
	});
</script>

<Chat />
