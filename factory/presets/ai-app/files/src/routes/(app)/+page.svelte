<script lang="ts">
	import Chat from '#lib/components/chat.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head><title>{m.home_title()} · {m.app_name()}</title></svelte:head>

<div class="mx-auto max-w-3xl">
	<h1 class="mb-6 text-3xl font-semibold tracking-tight">{m.home_title()}</h1>
	<Chat />
</div>
