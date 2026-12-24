<script lang="ts">
	import UpdatePrompt from '#generated/lib/components/update-prompt.svelte';
	import type { DemoProps } from '../controls.js';
	import type { updatePrompt } from '../blocks.js';

	let { values }: DemoProps<typeof updatePrompt> = $props();

	/** As much of a service worker as the component touches. */
	function pretend(waiting: boolean) {
		const container = new EventTarget();
		const worker = {
			postMessage: () => container.dispatchEvent(new Event('controllerchange'))
		};
		const registration = Object.assign(new EventTarget(), {
			installing: null,
			waiting: waiting ? worker : null,
			update: () => Promise.resolve()
		});
		Object.assign(container, { controller: {}, ready: Promise.resolve(registration) });
		Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container });
	}

	// Before the component below is created and looks for the real one.
	$effect.pre(() => pretend(values.waiting));
</script>

<p class="pb-16 text-sm text-muted-foreground">The page of the app</p>
{#key values.waiting}
	<UpdatePrompt />
{/key}
