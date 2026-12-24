<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.pwa_offline_title()} · {m.app_name()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.pwa_offline_title()}</h1>
<p class="mt-2 max-w-prose text-muted-foreground">{m.pwa_offline_text()}</p>
