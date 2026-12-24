<script lang="ts">
	import AreaChart from '#generated/lib/components/charts/area-chart.svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { DemoProps } from '../controls.js';
	import type { areaChart } from '../blocks.js';

	let { values }: DemoProps<typeof areaChart> = $props();

	interface Row {
		day: Date;
		shop: number;
		online: number;
	}

	// Invented, but the same on every visit.
	const data = $derived(
		Array.from({ length: values.days }, (_, index): Row => ({
			day: new Date(2026, 4, index + 1),
			shop: Math.round(34 + 14 * Math.sin(index * 0.9) + index * 0.4),
			online: Math.round(20 + 8 * Math.cos(index * 0.6) + index * 0.7)
		}))
	);
	const series = $derived([
		{ label: 'Shop', value: (row: Row) => row.shop },
		...(values.second ? [{ label: 'Online', value: (row: Row) => row.online }] : [])
	]);
	const day = new Intl.DateTimeFormat(getLocale(), { day: 'numeric', month: 'short' });
</script>

<AreaChart
	{data}
	{series}
	x={(row: Row) => row.day}
	xLabel={values.xLabel}
	caption={values.caption}
	formatX={(value: Date) => day.format(value)}
	formatY={(value: number) => value.toLocaleString(getLocale())}
/>
