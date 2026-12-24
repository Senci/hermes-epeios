<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head><title>{m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.home_title()}</h1>
<p class="mt-2 mb-6 text-muted-foreground">{m.home_text()}</p>
<Button href={resolve(localized('/projects'))}>{m.home_action()}</Button>
