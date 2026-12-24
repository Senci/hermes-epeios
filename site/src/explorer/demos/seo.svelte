<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '#generated/lib/components/seo.svelte';
	import type { DemoProps } from '../controls.js';
	import type { seo } from '../blocks.js';

	let { values }: DemoProps<typeof seo> = $props();

	let tags = $state.raw<string[]>([]);

	// Reads the real head, so the list cannot claim more than the component does.
	onMount(() => {
		const read = () =>
			(tags = [
				...document.head.querySelectorAll('title'),
				...document.head.querySelectorAll(
					'meta[name=description], link[rel=canonical], link[rel=alternate], meta[property], meta[name^=twitter]'
				)
			].map(({ outerHTML }) => outerHTML.replaceAll('&amp;', '&')));
		const observer = new MutationObserver(read);
		observer.observe(document.head, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true
		});
		read();
		return () => observer.disconnect();
	});
</script>

<Seo
	title={values.title || undefined}
	description={values.description}
	type={values.type}
	image={values.image || undefined}
/>

<ul class="grid gap-2 font-mono text-xs leading-relaxed">
	{#each tags as tag, index (index)}
		<li class="border-l-2 pl-3 wrap-anywhere">{tag}</li>
	{/each}
</ul>
