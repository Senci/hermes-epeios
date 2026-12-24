<script lang="ts">
	import type { PluginContext, host as Host } from '@hermes/plugin-sdk';

	type Props = { host: typeof Host; storage: PluginContext['storage'] };

	let { host, storage }: Props = $props();

	// svelte-ignore state_referenced_locally
	const { gateway } = host.state;
	// svelte-ignore state_referenced_locally
	let count = $state(storage.get('count', 0));

	function increase() {
		count += 1;
		storage.set('count', count);
	}
</script>

<section>
	<h1>{{title}}</h1>
	<p>Gateway: <output>{$gateway}</output></p>
	<button type="button" onclick={increase}>Clicked {count} times</button>
</section>

<style>
	section {
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: 1rem;
		color: var(--ui-text-primary, currentColor);
		font-size: 0.875rem;
	}

	h1 {
		margin: 0 0 0.5rem;
		font-size: 1.125rem;
	}

	p {
		color: var(--ui-text-secondary);
	}

	button {
		border: 1px solid var(--ui-stroke-secondary);
		border-radius: 0.375rem;
		padding: 0.375rem 0.75rem;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:hover {
		border-color: var(--ui-accent);
	}

	button:focus-visible {
		outline: 2px solid var(--ui-accent);
		outline-offset: 2px;
	}
</style>
