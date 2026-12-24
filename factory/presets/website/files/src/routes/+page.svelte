<script lang="ts">
	import { resolve } from '$app/paths';
	@@site.imports@@
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';

	const email = 'hello@example.org';
	const topics = [
		{ title: m.home_what_title, text: m.home_what_text },
		{ title: m.home_how_title, text: m.home_how_text },
		{ title: m.home_cost_title, text: m.home_cost_text }
	];
</script>

@@home.head@@

<div class="py-8 sm:py-16">
	<h1 class="max-w-4xl font-serif text-4xl leading-[1.1] tracking-tight text-balance sm:text-6xl">
		{m.home_title()}
	</h1>
	<p class="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">{m.home_lead()}</p>
	<p class="mt-6">
		<a href={resolve(localized('/about'))} class="font-medium underline underline-offset-4">
			{m.home_action()}
		</a>
	</p>
</div>

{#each topics as { title, text } (title)}
	<section class="grid gap-x-8 gap-y-2 border-t py-8 md:grid-cols-3">
		<h2 class="font-serif text-2xl">{title()}</h2>
		<p class="max-w-prose leading-relaxed text-pretty md:col-span-2">{text()}</p>
	</section>
{/each}

<section class="grid gap-x-8 gap-y-2 border-t py-8 md:grid-cols-3">
	<h2 class="font-serif text-2xl">{m.home_contact_title()}</h2>
	<div class="md:col-span-2">
		<p>{m.home_contact_text()}</p>
		<p class="mt-2">
			<a href="mailto:{email}" class="font-medium underline underline-offset-4">{email}</a>
		</p>
	</div>
</section>
