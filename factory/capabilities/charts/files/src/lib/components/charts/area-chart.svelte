<script lang="ts" generics="Row">
	import { cn } from '#lib/utils.js';

	type Props = {
		data: Row[];
		x: (row: Row) => Date;
		xLabel: string;
		/** Up to two series are told apart by the default colours. Pass `color` for more. */
		series: { label: string; value: (row: Row) => number; color?: string }[];
		caption: string;
		formatX: (value: Date) => string;
		formatY: (value: number) => string;
		class?: string;
	};

	let { data, x, xLabel, series, caption, formatX, formatY, class: className }: Props = $props();

	// LayerChart is larger than the rest of a page, so it does not hold up hydration.
	const plot = () => import('./area-chart-plot.svelte');

	// The greys of the theme that keep a contrast of 3:1 to the background and to each other.
	const colors = ['light-dark(var(--chart-5), var(--chart-1))', 'var(--chart-2)'];
	const colored = $derived(
		series.map((item, index) => ({
			...item,
			key: item.label,
			color: item.color ?? colors[index % colors.length]
		}))
	);
</script>

<figure class={cn('relative', className)}>
	<figcaption class="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
		<span class="font-medium">{caption}</span>
		{#if colored.length > 1}
			<span class="flex flex-wrap gap-x-4 text-muted-foreground" aria-hidden="true">
				{#each colored as item (item.label)}
					<span class="flex items-center gap-1.5">
						<span class="size-2.5 rounded-xs" style:background-color={item.color}></span>
						{item.label}
					</span>
				{/each}
			</span>
		{/if}
	</figcaption>

	<!-- The table below says the same in words. Without scripts it takes the place of the drawing. -->
	<div class="h-64 text-xs noscript:hidden" aria-hidden="true">
		{#await plot() then { default: Plot }}
			<Plot {data} {x} series={colored} {formatX} {formatY} />
		{/await}
	</div>

	<div class="sr-only noscript:not-sr-only">
		<table class="w-full tabular-nums [&_th]:text-start">
			<caption class="sr-only">{caption}</caption>
			<thead>
				<tr>
					<th scope="col">{xLabel}</th>
					{#each series as item (item.label)}<th scope="col">{item.label}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each data as row, index (index)}
					<tr>
						<th scope="row">{formatX(x(row))}</th>
						{#each series as item (item.label)}<td>{formatY(item.value(row))}</td>{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</figure>
