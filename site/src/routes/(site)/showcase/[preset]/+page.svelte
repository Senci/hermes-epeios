<script lang="ts">
	import { resolve } from '$app/paths';
	import cover from '#generated/cover.jpg';
	import Seo from '#generated/lib/components/seo.svelte';
	import Command from '#lib/components/command.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { runs } from '#lib/showcase.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const app = $derived(data.app);
	const pictures = $derived(
		[
			{ src: app.light, scheme: m.showcase_light() },
			{ src: app.dark, scheme: m.showcase_dark() }
		].filter(({ src }) => src)
	);
	// The demo is another app below this one, so `resolve()` does not know its address.
	const demo = $derived(
		`${import.meta.env.BASE_PATH ?? ''}/demo/${app.id}/${getLocale() === 'de' ? 'de' : ''}`
	);
	const link =
		'font-medium underline decoration-mane decoration-2 underline-offset-4 hover:decoration-current';
</script>

<Seo title={app.name} description={app.text()} image={cover} />

<p class="text-sm">
	<a href={resolve(localized('/showcase'))} class={link}>{m.showcase_back()}</a>
</p>
<h1 class="mt-4 display text-4xl sm:text-5xl">{app.name}</h1>
<p class="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">{app.text()}</p>
{#if !app.why && app.light}
	<p class="mt-6">
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- see above -->
		<a href={demo} rel="external" class={[link, 'text-lg']}>{m.showcase_open()}</a>
	</p>
{/if}

<div class="mt-10 grid gap-6 lg:grid-cols-2">
	{#each pictures as { src, scheme } (scheme)}
		<figure>
			<img
				{src}
				alt={m.showcase_shot({ name: app.name, scheme: scheme.toLowerCase() })}
				width="1440"
				height="900"
				class="h-auto w-full rounded-lg border"
			/>
			<figcaption class="mt-2 text-sm text-muted-foreground">{scheme}</figcaption>
		</figure>
	{:else}
		<p class="text-muted-foreground">{m.showcase_none()}</p>
	{/each}
</div>

<div class="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
	<section>
		<h2 class="display text-2xl">{m.showcase_create()}</h2>
		<Command
			code="node skills/scaffold/scripts/epeios.mjs create ../my-app --preset {app.id}"
			class="mt-4"
		/>
		<p class="mt-3">
			{m.showcase_ask()} <code class="font-mono text-sm">epeios:{app.skill}</code>.
		</p>
	</section>
	<section>
		<h2 class="display text-2xl">{m.showcase_contents()}</h2>
		<dl class="mt-4 divide-y border-y">
			<div class="grid grid-cols-[8rem_minmax(0,1fr)] gap-4 py-3">
				<dt class="text-muted-foreground">{m.scenario_with()}</dt>
				<dd class={{ 'font-mono text-sm': app.capabilities.length > 0 }}>
					{app.capabilities.join(', ') || m.scenario_none()}
				</dd>
			</div>
			<div class="grid grid-cols-[8rem_minmax(0,1fr)] gap-4 py-3">
				<dt class="text-muted-foreground">{m.scenario_runs()}</dt>
				<dd>{runs(app)}</dd>
			</div>
		</dl>
	</section>
	<section class="lg:col-span-2">
		<h2 class="display text-2xl">{app.why ? m.showcase_no_demo() : m.showcase_live()}</h2>
		<p class="mt-3 max-w-2xl leading-relaxed text-pretty">
			{app.why ? app.why() : m.showcase_live_text()}
		</p>
	</section>
</div>
