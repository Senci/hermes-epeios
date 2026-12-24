<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head><title>{m.error_title()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.error_title()}</h1>
<p class="mt-2 mb-6 text-muted-foreground">
	{page.status === 404 ? m.error_not_found() : m.error_generic()}
</p>
<Button href={resolve(localized('/'))}>{m.error_home()}</Button>
