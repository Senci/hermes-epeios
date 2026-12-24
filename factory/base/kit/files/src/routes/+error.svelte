<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';

	const missing = $derived(page.status === 404);
	const title = $derived(missing ? m.error_not_found_title() : m.error_title());
</script>

<svelte:head><title>{title} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{title}</h1>
<p class="mt-2 mb-6 text-muted-foreground">
	{missing ? m.error_not_found() : m.error_generic()}
</p>
<Button href={resolve(localized('/'))}>{m.error_home()}</Button>
