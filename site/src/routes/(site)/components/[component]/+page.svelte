<script lang="ts">
	import { resolve } from '$app/paths';
	import { entries } from '#explorer/entries.js';
	import cover from '#generated/cover.jpg';
	import Seo from '#generated/lib/components/seo.svelte';
	import Command from '#lib/components/command.svelte';
	import Playground from '#lib/components/playground.svelte';
	import PropsTable from '#lib/components/props-table.svelte';
	import { localized, repository } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const entry = $derived(entries.find(({ id }) => id === data.id));
	const cli = 'node <plugin>/skills/scaffold/scripts/epeios.mjs';
	const origin = $derived(
		{
			base: {
				text: m.origin_base(),
				action: m.origin_create(),
				command: `${cli} create my-app --preset minimal`
			},
			capabilities: {
				text: m.origin_capability({ name: data.module }),
				action: m.origin_add(),
				command: `${cli} add ${data.module} --dir .`
			},
			presets: {
				text: m.origin_preset({ name: data.module }),
				action: m.origin_create(),
				command: `${cli} create my-app --preset ${data.module}`
			}
		}[data.kind]
	);
	const heading = 'display mt-14 mb-4 text-2xl sm:text-3xl';
</script>

{#if entry}
	<Seo title={entry.name[locale]} description={entry.summary[locale]} image={cover} />

	<div class="min-w-0">
		<h1 class="display text-4xl sm:text-5xl">{entry.name[locale]}</h1>
		<p class="mt-3 max-w-prose text-lg text-pretty text-muted-foreground">
			{entry.summary[locale]}
		</p>
		<p class="mt-3 text-sm">{origin.text}</p>

		<h2 class="sr-only">{m.try_title()}</h2>
		<div class="mt-8">
			{#key entry.id}<Playground {entry} name={entry.name[locale]} />{/key}
		</div>

		<h3 class="mt-8 mb-2 font-semibold">{origin.action}</h3>
		<Command code={origin.command} />
		<p class="mt-2 text-sm text-muted-foreground">
			<a
				href={resolve(localized('/docs/how-to/existing-project'))}
				class="underline underline-offset-4 hover:text-foreground"
			>
				{m.origin_plugin()}
			</a>
		</p>

		<h2 class={heading}>{m.props_title()}</h2>
		{#each data.files as file (file.name)}
			{#if data.files.length > 1}
				<h3 class="mt-6 mb-2 font-mono text-sm font-semibold">{file.name}</h3>
			{/if}
			<PropsTable {file} />
		{/each}

		<h2 class={heading}>{m.keyboard_title()}</h2>
		{#if entry.keyboard.length > 0}
			<dl lang="en" class="divide-y border-y">
				{#each entry.keyboard as [key, effect] (key)}
					<div class="grid gap-x-6 py-2.5 sm:grid-cols-[11rem_1fr]">
						<dt class="font-semibold">{key}</dt>
						<dd class="text-pretty">{effect}</dd>
					</div>
				{/each}
			</dl>
		{:else}
			<p>{m.keyboard_none()}</p>
		{/if}

		<h2 class={heading}>{m.accessibility_title()}</h2>
		<ul lang="en" class="max-w-prose list-disc space-y-2 ps-5 leading-relaxed marker:text-mane">
			{#each entry.accessibility as note (note)}<li>{note}</li>{/each}
		</ul>

		<h2 class={heading}>{m.source_title()}</h2>
		<div class="divide-y border-y">
			{#each data.files as file (file.name)}
				<details>
					<summary
						class="cursor-pointer py-3 font-mono text-sm font-semibold hover:text-primary focus-visible:ring-3 focus-visible:ring-ring"
					>
						{file.name}
					</summary>
					<p class="mb-3 text-sm">
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- on GitHub -->
						<a href="{repository}/blob/main/{file.source}" class="underline underline-offset-4">
							{file.name}
							{m.source_github()}
						</a>
					</p>
					<!-- eslint-disable svelte/no-at-html-tags -- escaped by the highlighter -->
					<pre
						lang="en"
						class="mb-4 rounded-lg border bg-card p-4 font-mono text-[0.8125rem] leading-relaxed wrap-anywhere whitespace-pre-wrap [tab-size:2]">{@html file.html}</pre>
					<!-- eslint-enable svelte/no-at-html-tags -->
				</details>
			{/each}
		</div>
		{#if locale !== 'en'}
			<p class="mt-8 text-sm text-muted-foreground">{m.english_notes()}</p>
		{/if}
	</div>
{/if}
