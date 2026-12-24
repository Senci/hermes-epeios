<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { entries } from '#explorer/entries.js';
	import SideMenu from '#lib/components/side-menu.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const locale = getLocale();
	const groups = [
		{ id: 'interface', title: m.group_interface() },
		{ id: 'blocks', title: m.group_blocks() }
	];
</script>

{#snippet menu()}
	<nav aria-label={m.components_title()} class="grid gap-5">
		{#each groups as { id, title } (id)}
			<div>
				<p class="px-2 pb-1 text-sm font-semibold">{title}</p>
				<ul class="grid gap-0.5">
					{#each entries.filter((entry) => entry.group === id) as entry (entry.id)}
						<li>
							<a
								href={resolve(localized(`/components/${entry.id}`))}
								aria-current={page.params.component === entry.id ? 'page' : undefined}
								class="menu-link"
							>
								{entry.name[locale]}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>
{/snippet}

<SideMenu label={m.components_menu()} {menu}>{@render children()}</SideMenu>
