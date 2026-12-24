<script lang="ts">
	import { resolve } from '$app/paths';
	import AreaChart from '#lib/components/charts/area-chart.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatCurrency, formatDate, formatNumber, toDate } from '#lib/format.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';
	import Orders from './orders.svelte';

	let { data }: PageProps = $props();

	const daily = $derived(data.daily.map((entry) => ({ ...entry, day: toDate(entry.day) })));
	type Entry = (typeof daily)[number];
	const figures = $derived(
		(
			[
				['revenue', m.dashboard_revenue(), formatCurrency],
				['orders', m.dashboard_orders(), formatNumber],
				['average', m.dashboard_average(), formatCurrency],
				['customers', m.dashboard_customers(), formatNumber]
			] as const
		).map(([key, label, format]) => {
			const before = data.previous[key];
			return {
				key,
				label,
				value: format(data.current[key]),
				// Nothing can be compared with zero.
				change: before
					? formatNumber(data.current[key] / before - 1, {
							style: 'percent',
							signDisplay: 'exceptZero',
							maximumFractionDigits: 1
						})
					: '–'
			};
		})
	);
	const period = $derived({
		from: formatDate(daily[0]?.day ?? new Date()),
		to: formatDate(daily.at(-1)?.day ?? new Date()),
		days: data.range
	});
</script>

<svelte:head><title>{m.dashboard_title()} · {m.app_name()}</title></svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-3xl font-semibold tracking-tight">{m.dashboard_title()}</h1>
			<p class="mt-1 text-muted-foreground">{m.dashboard_period(period)}</p>
		</div>
		<nav aria-label={m.dashboard_range()} class="flex rounded-lg border p-0.5">
			{#each data.ranges as days (days)}
				<a
					href={resolve(localized(`/dashboard?days=${days}`))}
					aria-current={days === data.range ? 'true' : undefined}
					data-sveltekit-noscroll
					class="rounded-md px-3 py-1.5 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-[current]:bg-primary aria-[current]:text-primary-foreground"
				>
					{m.dashboard_days({ days })}
				</a>
			{/each}
		</nav>
	</div>

	<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each figures as figure (figure.key)}
			<li>
				<Card.Root class="h-full">
					<Card.Content>
						<h2 class="text-muted-foreground">{figure.label}</h2>
						<p class="mt-1 text-2xl font-semibold tabular-nums">{figure.value}</p>
						<p class="mt-1 text-xs text-muted-foreground">
							{m.dashboard_change({ change: figure.change })}
						</p>
					</Card.Content>
				</Card.Root>
			</li>
		{/each}
	</ul>

	<Card.Root>
		<Card.Content>
			<AreaChart
				data={daily}
				x={(entry: Entry) => entry.day}
				xLabel={m.dashboard_day()}
				series={[
					{ label: m.dashboard_revenue(), value: (entry: Entry) => entry.revenue },
					{ label: m.dashboard_previous(), value: (entry: Entry) => entry.previous }
				]}
				caption={m.dashboard_daily()}
				formatX={(day: Date) => formatDate(day, { day: 'numeric', month: 'short' })}
				formatY={(value: number) => formatCurrency(value, { maximumFractionDigits: 0 })}
			/>
		</Card.Content>
	</Card.Root>

	<section class="space-y-4">
		<h2 class="text-xl font-semibold tracking-tight">{m.dashboard_latest()}</h2>
		<Orders orders={data.orders} />
	</section>
</div>
