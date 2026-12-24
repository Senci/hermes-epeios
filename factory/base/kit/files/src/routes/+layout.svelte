<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	@@layout.imports@@
	import { localized, mainNavigation } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { deLocalizeHref, getLocale, locales } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const path = $derived(deLocalizeHref(page.url.pathname));
	const linkClass =
		'rounded-md px-3 py-2 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-[current]:font-semibold';
</script>

<a
	href="#content"
	class="sr-only z-50 rounded-md bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
>
	{m.skip_to_content()}
</a>

<div class="flex min-h-dvh flex-col">
	<header class="border-b">
		<div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
			<a href={resolve(localized('/'))} class={[linkClass, 'font-semibold']}>{m.app_name()}</a>
			<nav aria-label={m.nav_main()} class="flex flex-wrap items-center">
				{#each mainNavigation as item (item.path)}
					<a
						href={resolve(localized(item.path))}
						aria-current={path === item.path ? 'page' : undefined}
						class={linkClass}
					>
						{item.label()}
					</a>
				{/each}
			</nav>
			<div class="ms-auto flex flex-wrap items-center">
				@@layout.actions@@
				<nav aria-label={m.language()} class="flex">
					{#each locales as locale (locale)}
						<a
							href={resolve(localized(path, locale))}
							hreflang={locale}
							lang={locale}
							aria-current={locale === getLocale() ? 'true' : undefined}
							data-sveltekit-reload
							class={[linkClass, 'uppercase']}
						>
							{locale}
						</a>
					{/each}
				</nav>
			</div>
		</div>
	</header>

	<main id="content" tabindex="-1" class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none">
		{@render children()}
	</main>
	@@layout.footer@@
</div>
