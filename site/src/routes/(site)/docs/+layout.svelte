<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import DocsSearch from '#generated/lib/components/docs-search.svelte';
	import SideMenu from '#lib/components/side-menu.svelte';
	import { delocalized, localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const path = $derived(delocalized(page.url.pathname));
</script>

{#snippet link(item: { path: string; locale: string; title: string })}
	<a
		href={resolve(localized(item.path))}
		lang={item.locale}
		aria-current={path === item.path ? 'page' : undefined}
		class="menu-link"
	>
		{item.title}
	</a>
{/snippet}

{#snippet menu()}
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

{#snippet search()}<DocsSearch />{/snippet}

<SideMenu label={m.docs_menu()} {menu} above={search}>{@render children()}</SideMenu>
