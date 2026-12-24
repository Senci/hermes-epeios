<script lang="ts">
	import { resolve } from '$app/paths';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { search, type SearchEntry } from '#lib/content/search.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const LIMIT = 8;
	const id = $props.id();

	let query = $state('');
	let entries = $state.raw<SearchEntry[]>();
	let failed = $state(false);

	const results = $derived(search(entries ?? [], query));

	// The index is only fetched by readers who search.
	async function load() {
		if (entries) return;
		try {
			const response = await fetch(resolve('/docs/search/[locale].json', { locale: getLocale() }));
			if (!response.ok) throw new Error(response.statusText);
			entries = (await response.json()) as SearchEntry[];
			failed = false;
		} catch {
			failed = true;
		}
	}
</script>

<search class="block">
	<Label for={id} class="mb-2">{m.docs_search_label()}</Label>
	<Input {id} type="search" autocomplete="off" bind:value={query} onfocus={load} oninput={load} />
	<p role="status" class="mt-2 text-sm text-muted-foreground empty:mt-0">
		{#if query.trim() && failed}{m.docs_search_failed()}{:else if query.trim() && entries}{m.docs_search_count(
				{ count: results.length }
			)}{/if}
	</p>
	{#if results.length > 0}
		<ul class="mt-2 divide-y border-y">
			{#each results.slice(0, LIMIT) as result (result.path + (result.id ?? ''))}
				<li lang={result.locale}>
					<a
						href={resolve(localized(result.path + (result.id ? `#${result.id}` : '')))}
						onclick={() => (query = '')}
						class="block px-1 py-2 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
					>
						<span class="font-medium">
							{result.title}{#if result.heading}&nbsp;› {result.heading}{/if}
						</span>
						<span class="block wrap-anywhere text-muted-foreground">{result.excerpt}</span>
					</a>
				</li>
			{/each}
		</ul>
		{#if results.length > LIMIT}
			<p class="mt-2 text-sm text-muted-foreground">{m.docs_search_more({ limit: LIMIT })}</p>
		{/if}
	{/if}
</search>
