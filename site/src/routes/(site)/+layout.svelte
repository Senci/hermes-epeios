<script lang="ts">
	import '#app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { delocalized, localized, mainNavigation, repository } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// `resolve()` refuses addresses with a double slash, which visitors can still type.
	const path = $derived(delocalized(page.url.pathname.replace(/\/{2,}/g, '/')));
	const current = (item: string) =>
		path === item ? 'page' : path.startsWith(`${item}/`) ? 'true' : undefined;
	const linkClass =
		'rounded-md px-3 py-2 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-[current]:font-semibold aria-[current]:underline aria-[current]:decoration-mane aria-[current]:decoration-2 aria-[current]:underline-offset-8';
	const footer = [
		{ href: repository, label: m.nav_github() },
		{ href: `${repository}/blob/main/CHANGELOG.md`, label: m.footer_changelog() },
		{ href: `${repository}/blob/main/docs/project/README.md`, label: m.footer_status() },
		{ href: `${repository}/blob/main/LICENSE`, label: m.footer_license() }
	];

	// Prerendered pages do not know their query, so a language link takes it over when it is used.
	const keepQuery = (event: Event & { currentTarget: HTMLAnchorElement }) =>
		(event.currentTarget.search = location.search);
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
		<div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-1 py-2">
			<a
				href={resolve(localized('/'))}
				aria-current={path === '/' ? 'page' : undefined}
				class="rounded-md px-3 py-1.5 display text-2xl hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
			>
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
				<nav aria-label={m.language()} class="flex">
					{#each locales as locale (locale)}
						<a
							href={resolve(localized(path, locale))}
							hreflang={locale}
							lang={locale}
							aria-current={locale === getLocale() ? 'true' : undefined}
							data-sveltekit-reload
							onpointerdown={keepQuery}
							onclick={keepQuery}
							class={[linkClass, 'uppercase']}
						>
							{locale}
						</a>
					{/each}
				</nav>
			</div>
		</div>
	</header>

	<main id="content" tabindex="-1" class="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none">
		{@render children()}
	</main>
	<footer class="mt-8 border-t">
		<div class="mx-auto max-w-7xl px-1 py-4 text-sm">
			<nav aria-label={m.nav_footer()} class="flex flex-wrap">
				{#each footer as { href, label } (href)}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- on GitHub -->
					<a {href} class={linkClass}>{label}</a>
				{/each}
			</nav>
			<p class="px-3 pt-2 text-muted-foreground">{m.footer_privacy()}</p>
		</div>
	</footer>
</div>
