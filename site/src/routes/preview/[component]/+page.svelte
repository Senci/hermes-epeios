<script lang="ts">
	import { onMount } from 'svelte';
	import {
		defaults,
		readTheme,
		readValues,
		type PreviewSize,
		type PreviewState,
		type Theme
	} from '#explorer/controls.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The prerendered page knows no query, so it starts with the first example.
	let values = $derived(defaults(data.entry));
	let theme = $state<Theme>('system');
	let content = $state<HTMLElement>();
	/** In a frame the page around it has the main landmark and the heading. */
	let framed = $state(false);

	$effect(() => {
		if (theme === 'system') delete document.documentElement.dataset.theme;
		else document.documentElement.dataset.theme = theme;
	});

	onMount(() => {
		const query = new URLSearchParams(location.search);
		values = readValues(data.entry, query);
		theme = readTheme(query);
		framed = window.parent !== window;
		if (!framed || !content) return;

		const receive = (event: MessageEvent<PreviewState>) => {
			if (event.source !== window.parent || event.origin !== location.origin) return;
			if (event.data.kind === 'epeios-state') ({ values, theme } = event.data);
		};
		window.addEventListener('message', receive);
		let first = true;
		const observer = new ResizeObserver(() => {
			const height = content?.offsetHeight ?? 0;
			const size: PreviewSize = { kind: 'epeios-size', height, first };
			window.parent.postMessage(size, location.origin);
			first = false;
		});
		observer.observe(content);
		return () => {
			window.removeEventListener('message', receive);
			observer.disconnect();
		};
	});

	/** Links of the documentation search leave the frame; addresses made up for an example lead nowhere. */
	function onclickcapture(event: MouseEvent) {
		const link = event.target instanceof Element && event.target.closest('a');
		if (!link || !framed) return;
		const url = new URL(link.href, location.href);
		if (url.pathname === location.pathname) return;
		event.preventDefault();
		event.stopPropagation();
		if (url.origin === location.origin) window.parent.location.href = url.href;
		else window.open(url, '_blank', 'noopener');
	}
</script>

<svelte:window {onclickcapture} />

<svelte:head>
	{#if data.entry.id !== 'seo'}<title>{data.entry.name.en} · Epeios</title>{/if}
	<meta name="robots" content="noindex" />
</svelte:head>

<div
	role={framed ? undefined : 'main'}
	class="grid min-h-dvh grid-cols-[minmax(0,1fr)] content-center"
>
	<div bind:this={content} class="p-6">
		{#if !framed}<h1 class="sr-only">{data.entry.name.en}</h1>{/if}
		<data.Demo {values} />
	</div>
</div>
