import type { Edge, Node } from '@xyflow/svelte';
import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { m } from '#lib/paraglide/messages.js';
import FlowCanvas from './flow-canvas.svelte';

const start: Node[] = [
	{ id: 'a', position: { x: 0, y: 0 }, data: { label: 'Draft' } },
	{ id: 'b', position: { x: 0, y: 120 }, data: { label: 'Published' } }
];

async function setup() {
	let nodes = $state.raw(start);
	let edges = $state.raw<Edge[]>([{ id: 'a-b', source: 'a', target: 'b' }]);
	const screen = await render(FlowCanvas, {
		label: 'Publishing',
		get nodes() {
			return nodes;
		},
		set nodes(next) {
			nodes = next;
		},
		get edges() {
			return edges;
		},
		set edges(next) {
			edges = next;
		}
	});
	return { screen, nodes: () => nodes, edges: () => edges };
}

it('is labelled and shows its nodes and controls', async () => {
	const { screen } = await setup();
	const canvas = screen.getByRole('application', { name: 'Publishing' });
	await expect.element(canvas.getByText('Published')).toBeVisible();
	await expect.element(screen.getByRole('button', { name: m.flow_zoom_in() })).toBeVisible();
	await expect.poll(() => canvas.element().querySelectorAll('.svelte-flow__edge').length).toBe(1);
});

it('moves and removes nodes by keyboard and writes the change back', async () => {
	const { screen, nodes, edges } = await setup();
	const node = screen.container.querySelector<HTMLElement>('.svelte-flow__node[data-id="a"]');
	await expect.element(node).toBeVisible();
	node?.focus();

	await userEvent.keyboard('{Enter}{ArrowRight}');
	await expect.poll(() => nodes()[0]?.position.x).toBeGreaterThan(0);

	await userEvent.keyboard('{Backspace}');
	await expect.poll(() => nodes().map(({ id }) => id)).toEqual(['b']);
	expect(edges()).toEqual([]);
});
