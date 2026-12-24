<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import DocsSearch from '#lib/components/docs-search.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { deLocalizeHref } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const path = $derived(deLocalizeHref(page.url.pathname));
</script>

{#snippet link(item: { path: string; locale: string; title: string })}
	<a
		href={resolve(localized(item.path))}
		lang={item.locale}
		aria-current={path === item.path ? 'page' : undefined}
		class="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-[current]:bg-accent aria-[current]:font-medium aria-[current]:text-foreground"
	>
		{item.title}
	</a>
{/snippet}

{#snippet navigation()}
	<nav aria-label={m.docs_nav()}>
		<ul class="grid gap-0.5">
			{#each data.navigation as group (group.path)}
				<li>
					{@render link(group)}
					{#if group.children.length > 0}
						<ul class="mb-2 ml-2 grid gap-0.5 border-l pl-2">
							{#each group.children as item (item.path)}
								<li>{@render link(item)}</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	</nav>
{/snippet}

<div class="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
	<div class="grid content-start gap-6">
		<DocsSearch />
		<div class="hidden lg:block">{@render navigation()}</div>
		<!-- Starts closed again on every page. -->
		{#key path}
			<details class="border-y py-2 lg:hidden">
				<summary class="cursor-pointer py-1 text-sm font-medium">{m.docs_menu()}</summary>
				<div class="pt-2">{@render navigation()}</div>
			</details>
		{/key}
	</div>
	{@render children()}
</div>
