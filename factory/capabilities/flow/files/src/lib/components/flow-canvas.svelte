<script lang="ts" generics="NodeType extends Node = Node, EdgeType extends Edge = Edge">
	import '@xyflow/svelte/dist/style.css';
	import {
		Background,
		Controls,
		SvelteFlow,
		type Edge,
		type Node,
		type SvelteFlowProps
	} from '@xyflow/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	type Props = Omit<SvelteFlowProps<NodeType, EdgeType>, 'nodes' | 'edges' | 'class'> & {
		/** Declare both with `$state.raw`: Svelte Flow replaces the arrays instead of changing them. */
		nodes: NodeType[];
		edges: EdgeType[];
		label: string;
		class?: string;
	};

	let {
		nodes = $bindable(),
		edges = $bindable(),
		label,
		class: className,
		...rest
	}: Props = $props();
</script>

<!-- Svelte Flow needs a parent with a height. -->
<div class={cn('h-96 overflow-hidden rounded-lg border', className)}>
	<SvelteFlow
		bind:nodes
		bind:edges
		fitView
		deleteKey={['Backspace', 'Delete']}
		aria-label={label}
		ariaLabelConfig={{
			'node.a11yDescription.default': m.flow_node_help(),
			'node.a11yDescription.keyboardDisabled': m.flow_node_help_static(),
			'node.a11yDescription.ariaLiveMessage': ({ x, y }) => m.flow_moved({ x, y }),
			'edge.a11yDescription.default': m.flow_edge_help(),
			'controls.ariaLabel': m.flow_controls(),
			'controls.zoomIn.ariaLabel': m.flow_zoom_in(),
			'controls.zoomOut.ariaLabel': m.flow_zoom_out(),
			'controls.fitView.ariaLabel': m.flow_fit(),
			'controls.interactive.ariaLabel': m.flow_lock(),
			'minimap.ariaLabel': m.flow_minimap(),
			'handle.ariaLabel': m.flow_handle()
		}}
		{...rest}
	>
		<Background />
		<Controls />
	</SvelteFlow>
</div>

<style>
	/* The library follows the colour scheme by itself; this maps it to the theme. */
	div {
		--xy-background-color: var(--background);
		--xy-node-background-color: var(--card);
		--xy-node-color: var(--card-foreground);
		--xy-node-border: 1px solid var(--muted-foreground);
		--xy-node-border-radius: var(--radius);
		--xy-edge-stroke: var(--muted-foreground);
		--xy-edge-stroke-selected: var(--foreground);
		--xy-attribution-background-color: var(--background);
	}

	/* The link must stay visible under the free licence; its own grey is too light to read. */
	div :global(.svelte-flow__attribution a) {
		color: var(--muted-foreground);
	}
</style>
