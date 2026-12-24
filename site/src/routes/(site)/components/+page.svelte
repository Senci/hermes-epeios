<script lang="ts">
	import { resolve } from '$app/paths';
	import { entries } from '#explorer/entries.js';
	import cover from '#generated/cover.jpg';
	import Seo from '#generated/lib/components/seo.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const locale = getLocale();
	const groups = [
		{ id: 'interface', title: m.group_interface() },
		{ id: 'blocks', title: m.group_blocks() }
	];
</script>

<Seo title={m.components_title()} description={m.components_description()} image={cover} />

<h1 class="display text-4xl sm:text-5xl">{m.components_title()}</h1>
<p class="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">{m.components_lead()}</p>

{#each groups as { id, title } (id)}
	<h2 class="mt-12 mb-4 display text-2xl">{title}</h2>
	<ul class="grid border-t border-l sm:grid-cols-2 lg:grid-cols-3">
		{#each entries.filter((entry) => entry.group === id) as entry (entry.id)}
			<li class="group relative border-r border-b hover:bg-card">
				<svg
					viewBox="0 0 96 56"
					aria-hidden="true"
					class="h-32 w-full border-b sheet fill-none stroke-line stroke-[1.25] py-6 [stroke-linejoin:round]"
				>
					<path d={entry.sketch[0]} />
					<path d={entry.sketch[1]} class="stroke-mane stroke-2" />
				</svg>
				<h3 class="px-5 pt-4 font-semibold">
					<a
						href={resolve(localized(`/components/${entry.id}`))}
						class="underline-offset-4 group-hover:underline after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring focus-visible:after:ring-inset"
					>
						{entry.name[locale]}
					</a>
				</h3>
				<p class="mt-1 px-5 pb-5 text-sm text-pretty text-muted-foreground">
					{entry.summary[locale]}
				</p>
			</li>
		{/each}
	</ul>
{/each}
