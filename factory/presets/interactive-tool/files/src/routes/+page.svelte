<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import X from '@lucide/svelte/icons/x';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ColorField from '#lib/components/color-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { contrastRatio, parseHex } from '#lib/contrast.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const criteria = [
		{ label: m.tool_normal_aa, minimum: 4.5 },
		{ label: m.tool_large_aa, minimum: 3 },
		{ label: m.tool_ui, minimum: 3 },
		{ label: m.tool_normal_aaa, minimum: 7 },
		{ label: m.tool_large_aaa, minimum: 4.5 }
	];

	let foreground = $state('#1a5fb4');
	let background = $state('#ffffff');
	let copied = $state<boolean>();
	let timer: ReturnType<typeof setTimeout> | undefined;

	// The last valid colours stay in place while someone types.
	let colors = $state.raw({ text: '#1a5fb4', on: '#ffffff' });
	const ratio = $derived(contrastRatio(colors.text, colors.on));
	// Rounded down, or 4.499 would read as 4.5 and still fail.
	const format = new Intl.NumberFormat(getLocale(), {
		maximumFractionDigits: 2,
		roundingMode: 'floor'
	});

	const address = () =>
		resolve(`${localized('/')}?text=${colors.text.slice(1)}&on=${colors.on.slice(1)}`);

	// Prerendered pages have no query, so it is read in the browser.
	onMount(() => {
		foreground = parseHex(page.url.searchParams.get('text') ?? '') ?? foreground;
		background = parseHex(page.url.searchParams.get('on') ?? '') ?? background;
		colors = { text: foreground, on: background };
		return () => clearTimeout(timer);
	});

	function update() {
		const text = parseHex(foreground);
		const on = parseHex(background);
		copied = undefined;
		if (!text || !on) return;
		colors = { text, on };
		// Browsers limit how often the address may change, and a colour picker fires constantly.
		clearTimeout(timer);
		timer = setTimeout(() => {
			void goto(address(), { replace: true, shallow: true, reset: false });
		}, 200);
	}

	function swap() {
		[foreground, background] = [background, foreground];
		update();
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(new URL(address(), location.href).href);
			copied = true;
		} catch {
			copied = false;
		}
	}
</script>

<svelte:head>
	<title>{m.tool_title()} · {m.app_name()}</title>
	<meta name="description" content={m.tool_text()} />
</svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.tool_title()}</h1>
<p class="mt-2 text-muted-foreground">{m.tool_text()}</p>

<div class="mt-8 grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
	<form onsubmit={(event) => event.preventDefault()} class="grid content-start gap-6">
		<ColorField label={m.tool_foreground()} bind:value={foreground} oninput={update} />
		<ColorField label={m.tool_background()} bind:value={background} oninput={update} />
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="lg" onclick={swap}>{m.tool_swap()}</Button>
			<Button variant="outline" size="lg" onclick={copy}>{m.tool_copy()}</Button>
		</div>
		<p role="status" class="text-sm text-muted-foreground">
			{#if copied !== undefined}{copied ? m.tool_copied() : m.tool_copy_failed()}{/if}
		</p>
	</form>

	<div class="min-w-0">
		<div
			class="rounded-lg border p-6"
			style:color={colors.text}
			style:background-color={colors.on}
			data-testid="sample"
		>
			<p class="text-2xl">{m.tool_sample_heading()}</p>
			<p class="mt-1">{m.tool_sample()}</p>
		</div>

		<p class="mt-6 flex flex-wrap items-baseline justify-between gap-x-4">
			<span class="text-sm font-medium" id="ratio">{m.tool_ratio()}</span>
			<output aria-labelledby="ratio" class="text-5xl font-semibold tracking-tight tabular-nums">
				{format.format(ratio)}:1
			</output>
		</p>

		<table class="mt-4 w-full text-sm">
			<thead class="text-left text-muted-foreground">
				<tr class="border-b">
					<th scope="col" class="py-2 pr-3 font-normal">{m.tool_criterion()}</th>
					<th scope="col" class="py-2 pr-3 font-normal">{m.tool_minimum()}</th>
					<th scope="col" class="py-2 font-normal">{m.tool_result()}</th>
				</tr>
			</thead>
			<tbody>
				{#each criteria as { label, minimum } (label)}
					<tr class="border-b">
						<th scope="row" class="py-2.5 pr-3 text-left font-normal">{label()}</th>
						<td class="py-2.5 pr-3 tabular-nums">{format.format(minimum)}:1</td>
						<td class="py-2.5">
							{#if ratio >= minimum}
								<span class="inline-flex items-center gap-1.5">
									<Check aria-hidden="true" class="size-4 shrink-0" />{m.tool_pass()}
								</span>
							{:else}
								<span class="inline-flex items-center gap-1.5 font-semibold text-destructive">
									<X aria-hidden="true" class="size-4 shrink-0" />{m.tool_fail()}
								</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="mt-3 text-sm text-muted-foreground">{m.tool_large_note()}</p>
	</div>
</div>
