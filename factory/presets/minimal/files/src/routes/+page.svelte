<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head><title>{m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.home_title()}</h1>
<p class="mt-2 text-muted-foreground">{m.home_text()}</p>
