<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';

	let waiting = $state.raw<ServiceWorker | null>(null);

	onMount(() => {
		if (!('serviceWorker' in navigator)) return;
		let registration: ServiceWorkerRegistration | undefined;

		const watch = (worker: ServiceWorker | null) =>
			worker?.addEventListener('statechange', () => {
				// Without a controller this is the first installation, not an update.
				if (worker.state === 'installed' && navigator.serviceWorker.controller) waiting = worker;
			});
		const onupdatefound = () => watch(registration?.installing ?? null);
		// Installed apps stay open for days, and browsers only look for updates on page loads.
		const onvisibilitychange = () => {
			if (document.visibilityState === 'visible') registration?.update().catch(() => {});
		};

		void navigator.serviceWorker.ready.then((ready) => {
			registration = ready;
			waiting = ready.waiting;
			onupdatefound();
			ready.addEventListener('updatefound', onupdatefound);
		});
		document.addEventListener('visibilitychange', onvisibilitychange);
		return () => {
			registration?.removeEventListener('updatefound', onupdatefound);
			document.removeEventListener('visibilitychange', onvisibilitychange);
		};
	});

	function update() {
		navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
			once: true
		});
		waiting?.postMessage('skip-waiting');
	}
</script>

<div role="status" class="sticky bottom-0">
	{#if waiting}
		<div class="border-t bg-background">
			<div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
				<p>{m.pwa_update_text()}</p>
				<Button size="sm" onclick={update}>{m.pwa_update_action()}</Button>
			</div>
		</div>
	{/if}
</div>
