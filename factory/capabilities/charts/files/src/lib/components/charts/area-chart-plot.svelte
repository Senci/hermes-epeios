<script lang="ts" generics="Row">
	import { AreaChart } from 'layerchart/svg';

	type Props = {
		data: Row[];
		x: (row: Row) => Date;
		series: { key: string; label: string; value: (row: Row) => number; color?: string }[];
		formatX: (value: Date) => string;
		formatY: (value: number) => string;
	};

	let { data, x, series, formatX, formatY }: Props = $props();
</script>

<AreaChart
	{data}
	{x}
	{series}
	seriesLayout="overlap"
	padding={{ top: 8, right: 24, bottom: 24, left: 56 }}
	props={{
		// Ticks sit on the data: a time scale would repeat a day when the period is short.
		xAxis: { format: formatX, ticks: data.map(x), tickOcclusion: { padding: 24 } },
		yAxis: { format: formatY },
		area: { fillOpacity: 0.12, line: { class: 'stroke-2' } },
		tooltip: {
			root: {
				portal: false,
				classes: { container: 'border bg-popover text-popover-foreground' }
			},
			header: { format: formatX },
			item: { format: formatY },
			hideTotal: true
		}
	}}
/>
