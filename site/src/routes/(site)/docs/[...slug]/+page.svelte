<script lang="ts">
	import cover from '#generated/cover.jpg';
	import Seo from '#generated/lib/components/seo.svelte';
	import { repository } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
</script>

<Seo title={data.doc.title} description={data.doc.description} type="article" image={cover} />

<article
	lang={data.doc.locale}
	class="grid content-start gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_13rem]"
>
	<header class="prose">
		{#if data.doc.locale !== locale}
			<p lang={locale} class="mb-6 border-l-2 pl-3 text-sm text-muted-foreground">
				{m.docs_untranslated()}
			</p>
		{/if}
		<h1>{data.doc.title}</h1>
	</header>
	{#if data.toc.length > 1}
		<nav aria-labelledby="toc" class="xl:col-start-2 xl:row-span-2 xl:row-start-1">
			<div class="xl:sticky xl:top-8">
				<h2 id="toc" lang={locale} class="mb-2 text-sm font-medium">{m.docs_toc()}</h2>
				<ul class="grid gap-1.5 border-l text-sm text-muted-foreground">
					{#each data.toc as { id, heading, depth } (id)}
						<li class={depth === 3 ? 'pl-6' : 'pl-3'}>
							<a href="#{id}" class="hover:text-foreground hover:underline">{heading}</a>
						</li>
					{/each}
				</ul>
			</div>
		</nav>
	{/if}
	<div class="prose min-w-0">
		<data.Document />
		<p lang={locale} class="border-t pt-4 text-sm">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- on GitHub -->
			<a href="{repository}/blob/main/{data.doc.source}">{m.docs_source()}</a>
		</p>
	</div>
</article>
