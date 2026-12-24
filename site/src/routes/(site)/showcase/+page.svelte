<script lang="ts">
	import { resolve } from '$app/paths';
	import cover from '#generated/cover.jpg';
	import Seo from '#generated/lib/components/seo.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { showcase } from '#lib/showcase.js';
</script>

<Seo title={m.showcase_title()} description={m.showcase_description()} image={cover} />

<h1 class="display text-4xl sm:text-5xl">{m.showcase_title()}</h1>
<p class="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">{m.showcase_lead()}</p>

<ul class="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
	{#each showcase as { id, name, text, why, light, dark } (id)}
		<li class="group relative">
			{#if light && dark}
				<picture>
					<source srcset={dark} media="(prefers-color-scheme: dark)" />
					<img
						src={light}
						alt=""
						width="1440"
						height="900"
						loading="lazy"
						class="h-auto w-full rounded-lg border group-hover:border-line"
					/>
				</picture>
			{/if}
			<h2 class="mt-4 display text-2xl">
				<a
					href={resolve(localized(`/showcase/${id}`))}
					class="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring"
				>
					{name}
				</a>
			</h2>
			<p class="mt-1 text-pretty text-muted-foreground">{text()}</p>
			{#if !why}
				<p class="mt-2 text-sm font-medium">{m.showcase_live()}</p>
			{/if}
		</li>
	{/each}
</ul>
