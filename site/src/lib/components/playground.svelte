<script lang="ts">
	import { untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Input } from '#generated/lib/components/ui/input/index.js';
	import {
		defaults,
		readTheme,
		readValues,
		themes,
		writeValues,
		type Entry,
		type PreviewSize,
		type PreviewState,
		type Theme,
		type Value,
		type Values
	} from '#explorer/controls.js';
	import Command from '#lib/components/command.svelte';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';

	let { entry, name }: { entry: Entry; name: string } = $props();

	const id = $props.id();
	const widths = ['full', '768', '320'] as const;
	type Width = (typeof widths)[number];

	// The page is prerendered without a query: the address is read once the page runs.
	const initial = untrack(() => entry);
	let values = $state.raw<Values>(defaults(initial));
	let theme = $state<Theme>('system');
	let width = $state<Width>('full');
	let height = $state(initial.height ?? 160);
	let frame = $state<HTMLIFrameElement>();
	/** Counts how often the preview has loaded; some examples reload it. */
	let loads = $state(0);

	const preview = $derived(resolve('/preview/[component]', { component: entry.id }));
	const address = $derived(resolve(localized(`/components/${entry.id}`)));
	const controls = $derived(Object.entries(entry.controls));

	function query(next: Values, view = true) {
		const params = writeValues(entry, next);
		if (theme !== 'system') params.set('theme', theme);
		if (view && width !== 'full') params.set('width', width);
		return params.size > 0 ? `?${params}` : '';
	}
	const examples = $derived(
		entry.examples.map((example) => {
			const state = { ...defaults(entry), ...example.values } as Values;
			return {
				name: example.name,
				href: address + query(state),
				current: Object.entries(state).every(([key, value]) => values[key] === value)
			};
		})
	);

	afterNavigate(({ shallow }) => {
		// Our own updates of the address come back here, while someone may already be typing on.
		if (shallow) return;
		const params = new URLSearchParams(location.search);
		values = readValues(entry, params);
		theme = readTheme(params);
		width = widths.find((item) => item === params.get('width')) ?? 'full';
	});

	let timer: ReturnType<typeof setTimeout> | undefined;
	function remember() {
		clearTimeout(timer);
		// Browsers limit how often an address may change.
		timer = setTimeout(() => {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- `address` is resolved
			void goto(address + query(values), { shallow: true, replace: true });
		}, 250);
	}
	$effect(() => () => clearTimeout(timer));

	function change(key: string, value: Value) {
		values = { ...values, [key]: value };
		remember();
	}

	$effect(() => {
		if (!loads) return;
		const state: PreviewState = { kind: 'epeios-state', values, theme };
		frame?.contentWindow?.postMessage(state, location.origin);
	});

	function receive(event: MessageEvent<PreviewSize>) {
		if (event.source !== frame?.contentWindow || event.origin !== location.origin) return;
		if (event.data.kind !== 'epeios-size') return;
		if (event.data.first) loads += 1;
		if (!entry.height) height = event.data.height;
	}

	const themeLabels = {
		system: m.try_theme_system,
		light: m.try_theme_light,
		dark: m.try_theme_dark
	};
	const chip =
		'cursor-pointer rounded-md border border-transparent px-2.5 py-1 text-sm hover:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring has-checked:border-input has-checked:bg-background has-checked:font-medium';
	const field =
		'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none';
	const aboutId = (key: string) => (entry.controls[key]?.about ? `${id}-${key}-about` : undefined);
</script>

<svelte:window onmessage={receive} />

{#snippet choice<T extends string>(
	legend: string,
	options: readonly T[],
	label: (option: T) => string,
	get: () => T,
	set: (option: T) => void
)}
	<fieldset class="flex flex-wrap items-center gap-1">
		<legend class="float-start me-2 text-sm text-muted-foreground">{legend}</legend>
		{#each options as option (option)}
			<label class={chip}>
				<input
					type="radio"
					name="{id}-{legend}"
					value={option}
					checked={option === get()}
					onchange={() => set(option)}
					class="sr-only"
				/>
				{label(option)}
			</label>
		{/each}
	</fieldset>
{/snippet}

<nav aria-label={m.try_examples()} class="mb-4 flex flex-wrap items-center gap-1">
	<span aria-hidden="true" class="me-2 text-sm text-muted-foreground">{m.try_examples()}</span>
	{#each examples as example (example.name)}
		<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved above, with a query added -->
		<a
			href={example.href}
			lang="en"
			aria-current={example.current ? 'true' : undefined}
			data-sveltekit-reset="off"
			class="rounded-md border px-2.5 py-1 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-[current]:border-line aria-[current]:bg-accent aria-[current]:font-medium"
		>
			{example.name}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/each}
</nav>

<p class="mb-4 hidden border-s-2 ps-3 text-sm noscript:block">{m.try_noscript()}</p>

<div class="overflow-hidden rounded-lg border">
	<div class="flex flex-wrap items-center gap-x-6 gap-y-2 border-b bg-muted px-3 py-2">
		{@render choice(
			m.try_width(),
			widths,
			(option) => (option === 'full' ? m.try_width_full() : `${option} px`),
			() => width,
			(option) => {
				width = option;
				remember();
			}
		)}
		{@render choice(
			m.try_theme(),
			themes,
			(option) => themeLabels[option](),
			() => theme,
			(option) => {
				theme = option;
				remember();
			}
		)}
		<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved above, with a query added -->
		<a
			href={preview + query(values, false)}
			target="_blank"
			class="rounded-md px-2 py-1 text-sm underline underline-offset-4 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:ms-auto"
		>
			{m.try_open()}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>

	<div class={['grid', controls.length > 0 && 'xl:grid-cols-[minmax(0,1fr)_17rem]']}>
		<!-- The dots show where the page ends when it is narrower than its place. -->
		<div
			class="flex overflow-x-auto bg-muted bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[14px_14px]"
		>
			<iframe
				bind:this={frame}
				src={preview}
				title={m.try_frame({ name })}
				style:width={width === 'full' ? '100%' : `${width}px`}
				style:min-height="{height}px"
				class="mx-auto h-auto shrink-0 bg-background"
			></iframe>
		</div>

		{#if controls.length > 0}
			<form
				aria-label={m.try_controls()}
				class="grid content-start gap-4 border-t p-4 xl:border-s xl:border-t-0"
				onsubmit={(event) => event.preventDefault()}
			>
				{#each controls as [key, control] (key)}
					{@const value = values[key]}
					<div class="grid gap-1.5">
						{#if control.kind === 'toggle'}
							<label class="flex w-fit cursor-pointer items-center gap-2 font-mono text-sm">
								<input
									type="checkbox"
									checked={value === true}
									aria-describedby={aboutId(key)}
									onchange={(event) => change(key, event.currentTarget.checked)}
									class="size-4 accent-primary focus-visible:ring-3 focus-visible:ring-ring"
								/>
								{key}
							</label>
						{:else}
							<label for="{id}-{key}" class="font-mono text-sm">{key}</label>
							{#if control.kind === 'select'}
								<select
									id="{id}-{key}"
									{value}
									aria-describedby={aboutId(key)}
									onchange={(event) => change(key, event.currentTarget.value)}
									class={field}
								>
									{#each control.options as option (option)}
										<option value={option} class="bg-background">{option}</option>
									{/each}
								</select>
							{:else if control.kind === 'number'}
								<Input
									id="{id}-{key}"
									type="number"
									min={control.min}
									max={control.max}
									{value}
									aria-describedby={aboutId(key)}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
										const { valueAsNumber, validity } = event.currentTarget;
										if (validity.valid && !Number.isNaN(valueAsNumber)) change(key, valueAsNumber);
									}}
								/>
							{:else}
								<Input
									id="{id}-{key}"
									{value}
									maxlength={200}
									autocomplete="off"
									aria-describedby={aboutId(key)}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
										change(key, event.currentTarget.value)}
								/>
							{/if}
						{/if}
						{#if control.about}
							<p id={aboutId(key)} lang="en" class="text-xs text-muted-foreground">
								{control.about}
							</p>
						{/if}
					</div>
				{/each}
			</form>
		{/if}
	</div>
</div>

{#if entry.standIn}
	<p lang="en" class="mt-4 max-w-prose border-s-4 border-mane ps-4 text-sm leading-relaxed">
		{entry.standIn}
	</p>
{/if}

<h3 class="mt-8 mb-2 font-semibold">{m.try_code()}</h3>
<Command code={entry.usage(values)} />
