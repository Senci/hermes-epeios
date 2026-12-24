<script lang="ts">
	import { page } from '$app/state';
	import { delocalized } from '#lib/navigation.js';
	import { pageUrl } from '#lib/page-url.js';
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale, getLocale, locales, type Locale } from '#lib/paraglide/runtime.js';

	interface Props {
		/** Leave out on the start page, which then carries only the name of the site. */
		title?: string;
		description: string;
		type?: 'website' | 'article';
		/** Address of a preview image, ideally 1200 x 630 pixels: `asset('preview.png')`. */
		image?: string;
	}

	let { title, description, type = 'website', image }: Props = $props();

	const path = $derived(delocalized(page.url.pathname));
	const translated = (locale: Locale) => pageUrl(path, locale, page.url.origin);
</script>

<svelte:head>
	<title>{title ? `${title} · ${m.app_name()}` : m.app_name()}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={translated(getLocale())} />
	{#each locales as locale (locale)}
		<link rel="alternate" hreflang={locale} href={translated(locale)} />
	{/each}
	<link rel="alternate" hreflang="x-default" href={translated(baseLocale)} />

	<meta property="og:type" content={type} />
	<meta property="og:site_name" content={m.app_name()} />
	<meta property="og:title" content={title ?? m.app_name()} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={translated(getLocale())} />
	{#if image}
		<meta property="og:image" content={new URL(image, page.url.href).href} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>
