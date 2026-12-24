<script lang="ts">
	import { resolve } from '$app/paths';
	import Seo from '#generated/lib/components/seo.svelte';
	import Command from '#lib/components/command.svelte';
	import Horse from '#lib/components/horse.svelte';
	import { localized, repository } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const parts = [
		{ title: m.part_base(), text: m.part_base_text() },
		{ title: m.part_adapter(), text: m.part_adapter_text() },
		{ title: m.part_capabilities(), text: m.part_capabilities_text() },
		{ title: m.part_preset(), text: m.part_preset_text() },
		{ title: m.part_checks(), text: m.part_checks_text() }
	];

	// A preset without a text here stops the build.
	const contents: Record<string, () => string> = {
		'ai-app': m.scenario_ai_app,
		dashboard: m.scenario_dashboard,
		'desktop-app': m.scenario_desktop_app,
		fullstack: m.scenario_fullstack,
		'hermes-desktop-app': m.scenario_hermes_desktop_app,
		'interactive-tool': m.scenario_interactive_tool,
		'knowledge-base': m.scenario_knowledge_base,
		'pwa-app': m.scenario_pwa_app,
		website: m.scenario_website
	};
	function describe(id: string) {
		const text = contents[id];
		if (!text) throw new Error(`No text for the preset ${id}.`);
		return text();
	}
	const runs = (adapter: string | null, capabilities: string[]) => {
		if (!adapter) return m.runs_hermes();
		if (capabilities.includes('tauri')) return m.runs_desktop();
		return adapter === 'node' ? m.runs_node() : m.runs_static();
	};

	const machine = [
		m.home_machine_write(),
		m.home_machine_keep(),
		m.home_machine_install(),
		m.home_machine_untested()
	];
	const link =
		'font-medium underline decoration-mane decoration-2 underline-offset-4 hover:decoration-current';
</script>

<Seo description={m.home_description()} />

<div class="grid items-center gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
	<div>
		<h1 class="display text-5xl sm:text-7xl">{m.home_title()}</h1>
		<p class="mt-6 max-w-xl text-lg leading-relaxed text-pretty">{m.home_lead()}</p>
		<h2 class="mt-10 mb-2 text-sm font-semibold">{m.home_install()}</h2>
		<Command code="hermes plugins install Senci/hermes-epeios --enable" class="max-w-xl" />
		<p class="mt-2 max-w-xl text-sm text-muted-foreground">{m.home_needs()}</p>
		<p class="mt-8 flex flex-wrap gap-x-8 gap-y-3">
			<a href={resolve(localized('/docs/tutorial/getting-started'))} class={link}>
				{m.home_tutorial()}
			</a>
			<a href={resolve(localized('/components'))} class={link}>{m.home_components()}</a>
		</p>
	</div>
	<figure class="mx-auto w-full max-w-md">
		<Horse />
		<figcaption class="mt-3 text-sm text-pretty text-muted-foreground">
			{m.home_drawing()}
		</figcaption>
	</figure>
</div>

<section class="mt-20">
	<h2 class="display text-3xl sm:text-4xl">{m.home_parts_title()}</h2>
	<ol class="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
		{#each parts as { title, text }, index (title)}
			<li class="border-t-2 border-line pt-3">
				<h3 class="font-semibold">
					<span aria-hidden="true" class="me-1 text-muted-foreground tabular-nums">
						{index + 1}
					</span>
					{title}
				</h3>
				<p class="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">{text}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="mt-20 grid gap-x-12 gap-y-6 lg:grid-cols-2">
	<div>
		<h2 class="display text-3xl sm:text-4xl">{m.home_ask_title()}</h2>
		<blockquote class="mt-6 border-s-4 border-mane ps-5 display text-2xl leading-snug">
			{m.home_ask_prompt()}
		</blockquote>
	</div>
	<div class="self-end">
		<p class="leading-relaxed text-pretty">{m.home_ask_text()}</p>
		<Command
			code="node skills/scaffold/scripts/epeios.mjs create ../solar --preset dashboard --with auth"
			class="mt-3"
		/>
		<p class="mt-3 text-sm text-muted-foreground">{m.home_ask_plain()}</p>
	</div>
</section>

<section class="mt-20">
	<h2 class="display text-3xl sm:text-4xl">{m.home_scenarios_title()}</h2>
	<p class="mt-3 text-muted-foreground">{m.home_scenarios_text()}</p>
	<!-- Below 768 pixels each row becomes a block; the roles keep it a table for screen readers. -->
	<!-- svelte-ignore a11y_no_redundant_roles -->
	<table role="table" class="mt-6 block w-full border-t text-start md:table">
		<thead role="rowgroup" class="sr-only md:not-sr-only md:table-header-group">
			<tr role="row" class="border-b text-sm text-muted-foreground">
				{#each [m.scenario_name(), m.scenario_what(), m.scenario_with(), m.scenario_runs()] as title (title)}
					<th role="columnheader" scope="col" class="py-2 pe-6 text-start font-normal">{title}</th>
				{/each}
			</tr>
		</thead>
		<tbody role="rowgroup" class="block md:table-row-group">
			{#each data.scenarios as { id, adapter, capabilities } (id)}
				<tr
					role="row"
					class="block border-b py-4 md:table-row [&>*]:md:py-4 [&>*]:md:align-baseline"
				>
					<th role="rowheader" scope="row" class="block pe-6 text-start md:table-cell">
						<code class="font-mono text-sm font-semibold whitespace-nowrap">{id}</code>
					</th>
					<td role="cell" class="mt-1 block pe-6 text-pretty md:table-cell">{describe(id)}</td>
					<td
						role="cell"
						class="mt-1 block pe-6 font-mono text-sm text-muted-foreground md:table-cell"
					>
						{#if capabilities.length > 0}
							{capabilities.join(', ')}
						{:else}
							<span class="font-sans">{m.scenario_none()}</span>
						{/if}
					</td>
					<td role="cell" class="mt-1 block text-sm text-muted-foreground md:table-cell">
						{runs(adapter, capabilities)}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>

<section class="mt-20 mb-8 grid gap-x-12 gap-y-6 lg:grid-cols-3">
	<h2 class="display text-3xl sm:text-4xl">{m.home_machine_title()}</h2>
	<div class="lg:col-span-2">
		<ul class="divide-y border-y">
			{#each machine as text (text)}
				<li class="py-3 leading-relaxed text-pretty">{text}</li>
			{/each}
		</ul>
		<p class="mt-5 flex flex-wrap gap-x-8 gap-y-3">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- on GitHub -->
			<a href="{repository}#security" class={link}>{m.home_machine_security()}</a>
			<a href="{repository}/blob/main/docs/project/README.md" class={link}>{m.footer_status()}</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</p>
	</div>
</section>
