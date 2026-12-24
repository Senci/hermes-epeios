<script lang="ts">
	// The horse of the cover as a workshop drawing. The numbers belong to the list next to it.
	const marks = [
		{ part: 'base', from: [120, 598], to: [186, 562] },
		{ part: 'adapter', from: [500, 480], to: [424, 470] },
		{ part: 'capabilities', from: [90, 246], to: [214, 318] },
		{ part: 'preset', from: [560, 120], to: [512, 158] },
		{ part: 'checks', from: [520, 340], to: [336, 354] }
	] as const;
</script>

<svg viewBox="40 60 560 580" aria-hidden="true" class="w-full sheet">
	<circle cx="328" cy="340" r="262" class="thin" />

	<g data-part="base">
		<path d="M170 520h292v26H170z" />
		<circle cx="214" cy="562" r="28" />
		<circle cx="418" cy="562" r="28" />
		<path class="thin" d="M214 534v56M186 562h56M418 534v56M390 562h56" />
	</g>
	<g data-part="adapter">
		<path
			d="M214 424h36l-8 96h-36zM276 424h32l-4 96h-32zM326 424h30l6 96h-32zM366 424l52-16 6 112h-34z"
		/>
	</g>
	<path class="mane" d="M160 312l36-12-18 72-28 80-18-52z" />
	<g data-part="capabilities">
		<path d="M196 300l206-14 28 106-38 32H214l-36-52z" />
		<path class="thin" d="M188 336l224-14M180 380l244-14M254 296l8 128M330 291l14 133" />
	</g>
	<g data-part="preset">
		<path d="M386 208l46-76 44 38-8 92-38 130-28-106z" />
		<path class="thin" d="M392 214l78-8M394 250l74-18" />
		<path d="M432 132l14-36 18 30 78 50 6 36-48 10-32-18 8-34z" />
		<circle cx="478" cy="160" r="4" class="eye" />
	</g>
	<path class="mane" d="M430 104v28l-44 76-30 6 16-44h-20l34-40-12-8z" />
	<g data-part="checks">
		<rect x="276" y="322" width="60" height="66" rx="3" />
		<path d="M291 354l12 13 20-24" class="check" />
	</g>

	{#each marks as { part, from, to }, index (part)}
		<path class="thin" d="M{from[0]} {from[1]}L{to[0]} {to[1]}" />
		<circle cx={to[0]} cy={to[1]} r="3" class="eye" />
		<circle cx={from[0]} cy={from[1]} r="17" class="mark" />
		<text x={from[0]} y={from[1]} dy="0.35em">{index + 1}</text>
	{/each}
</svg>

<style>
	path,
	circle,
	rect {
		stroke: var(--line);
		stroke-width: 2.5;
		stroke-linejoin: round;
		stroke-linecap: round;
		fill: none;
	}
	.eye {
		stroke: none;
	}
	.eye {
		fill: var(--line);
	}
	.thin {
		stroke-width: 1;
	}
	g > path:first-child,
	g > circle,
	[data-part='preset'] > path:not(.thin) {
		fill: color-mix(in oklab, var(--line) 12%, var(--background));
	}
	.mane {
		stroke: var(--mane);
		fill: color-mix(in oklab, var(--mane) 30%, var(--background));
	}
	[data-part='checks'] > * {
		stroke: var(--hatch);
	}
	[data-part='checks'] > rect {
		fill: color-mix(in oklab, var(--hatch) 14%, var(--background));
	}
	.check {
		stroke-width: 5;
	}
	.mark {
		fill: var(--background);
		stroke-width: 1.5;
	}
	text {
		fill: var(--foreground);
		font:
			600 17px ui-sans-serif,
			system-ui,
			sans-serif;
		text-anchor: middle;
	}
</style>
