<script lang="ts">
	@@site.imports@@
	import { m } from '#lib/paraglide/messages.js';

	const sections = [
		{ title: m.about_story_title, text: m.about_story_text },
		{ title: m.about_people_title, text: m.about_people_text },
		{ title: m.about_principles_title, text: m.about_principles_text }
	];
</script>

@@about.head@@

<div class="max-w-prose sm:py-8">
	<h1 class="font-serif text-4xl tracking-tight sm:text-5xl">{m.about_title()}</h1>
	<p class="mt-4 text-lg text-pretty text-muted-foreground">{m.about_lead()}</p>
	{#each sections as { title, text } (title)}
		<h2 class="mt-10 font-serif text-2xl">{title()}</h2>
		<p class="mt-2 leading-relaxed text-pretty">{text()}</p>
	{/each}
</div>
