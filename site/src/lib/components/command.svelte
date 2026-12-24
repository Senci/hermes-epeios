<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	let { code, class: className }: { code: string; class?: string } = $props();

	let result = $state('');

	async function copy() {
		try {
			await navigator.clipboard.writeText(code);
			result = m.copied();
		} catch {
			result = m.copy_failed();
		}
		setTimeout(() => (result = ''), 2500);
	}
</script>

<div class={['rounded-lg border bg-card', className]}>
	<div class="flex items-start gap-3 py-2 ps-4 pe-2">
		<pre
			class="min-w-0 flex-1 py-1 font-mono text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap [tab-size:2]">{code}</pre>
		<button
			type="button"
			onclick={copy}
			class="rounded-md border bg-background px-2.5 py-1 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring noscript:hidden"
		>
			{m.copy()}
		</button>
	</div>
	<p role="status" class="border-t px-4 py-1.5 text-sm text-muted-foreground empty:hidden">
		{result}
	</p>
</div>
