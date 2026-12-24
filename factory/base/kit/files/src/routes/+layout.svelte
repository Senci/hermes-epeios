<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	@@layout.imports@@
	import { delocalized, localized, mainNavigation } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	@@layout.runtime@@
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// `resolve()` refuses addresses with a double slash, which visitors can still type.
	const path = $derived(delocalized(page.url.pathname.replace(/\/{2,}/g, '/')));
	const current = (item: string) =>
		path === item ? 'page' : path.startsWith(`${item}/`) ? 'true' : undefined;
	const linkClass =
		'rounded-md px-3 py-2 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-[current]:font-semibold';
	@@layout.script@@
</script>

<a
	href="#content"
	class="sr-only z-50 rounded-md bg-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-2"
>
	{m.skip_to_content()}
</a>

<div class="flex min-h-dvh flex-col">
	<header class="border-b">
		<!-- 4 px here and 12 px in each link line up with the content, also where links wrap. -->
		<div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-1 py-2">
			<a href={resolve(localized('/'))} class={[linkClass, 'font-semibold']}>
				{m.app_name()}
			</a>
			<nav aria-label={m.nav_main()} class="flex flex-wrap items-center">
				{#each mainNavigation as item (item.path)}
					<a
						href={resolve(localized(item.path))}
						aria-current={current(item.path)}
						class={linkClass}
					>
						{item.label()}
					</a>
				{/each}
			</nav>
			<div class="ms-auto flex flex-wrap items-center">
				@@layout.actions@@
				@@layout.language@@
			</div>
		</div>
	</header>

	<main id="content" tabindex="-1" class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none">
		{@render children()}
	</main>
	@@layout.footer@@
</div>
