<script lang="ts">
	import { resolve } from '$app/paths';
	import DocsSearch from '#lib/components/docs-search.svelte';
	@@site.imports@@
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

@@home.head@@

<div class="max-w-2xl sm:pt-8">
	<h1 class="text-4xl font-semibold tracking-tight">{m.home_title()}</h1>
	<p class="mt-3 mb-8 text-lg text-muted-foreground">{m.home_text()}</p>
	<DocsSearch />
</div>

<div class="mt-12 border-b">
	{#each data.topics as topic (topic.path)}
		<section lang={topic.locale} class="grid gap-x-8 gap-y-3 border-t py-6 md:grid-cols-2">
			<div>
				<h2 class="text-xl font-semibold">
					<a href={resolve(localized(topic.path))} class="underline-offset-4 hover:underline">
						{topic.title}
					</a>
				</h2>
				<p class="mt-1 text-muted-foreground">{topic.description}</p>
			</div>
			{#if topic.articles.length > 0}
				<ul class="grid content-start gap-2">
					{#each topic.articles as article (article.path)}
						<li>
							<a href={resolve(localized(article.path))} class="underline underline-offset-4">
								{article.title}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/each}
</div>
