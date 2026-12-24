<script lang="ts">
	import FlowCanvas from '#generated/lib/components/flow-canvas.svelte';
	import type { Edge, Node } from '@xyflow/svelte';
	import type { DemoProps } from '../controls.js';
	import type { flowCanvas } from '../blocks.js';

	let { values }: DemoProps<typeof flowCanvas> = $props();

	const node = (id: string, x: number, y: number, label: string): Node => ({
		id,
		position: { x, y },
		data: { label }
	});
	let nodes = $state.raw([
		node('request', 100, 0, 'Request'),
		node('skill', 100, 90, 'Skill'),
		node('preset', 0, 180, 'Preset'),
		node('capabilities', 200, 180, 'Capabilities'),
		node('app', 100, 270, 'App')
	]);
	const edge = (source: string, target: string): Edge => ({
		id: `${source}-${target}`,
		source,
		target
	});
	let edges = $state.raw([
		edge('request', 'skill'),
		edge('skill', 'preset'),
		edge('skill', 'capabilities'),
		edge('preset', 'app'),
		edge('capabilities', 'app')
	]);
</script>

<FlowCanvas
	bind:nodes
	bind:edges
	label={values.label}
	nodesDraggable={values.nodesDraggable}
	class="h-96"
/>
