<script lang="ts">
	@@site.imports@@
	import { m } from '#lib/paraglide/messages.js';

	const details = [
		{ label: m.legal_provider, value: m.legal_provider_value },
		{ label: m.legal_address, value: m.legal_address_value },
		{ label: m.legal_representative, value: m.legal_representative_value },
		{ label: m.legal_contact, value: m.legal_contact_value },
		{ label: m.legal_register, value: m.legal_register_value },
		{ label: m.legal_vat, value: m.legal_vat_value }
	];
</script>

@@legal.head@@

<div class="max-w-2xl sm:py-8">
	<h1 class="font-serif text-4xl tracking-tight sm:text-5xl">{m.legal_title()}</h1>

	<!-- Delete this note once the details are complete. -->
	<div class="mt-6 border-2 border-dashed border-foreground/50 p-4">
		<p class="font-semibold">{m.legal_placeholder_title()}</p>
		<p class="mt-1 text-sm">{m.legal_placeholder_text()}</p>
	</div>

	<dl class="mt-8 divide-y border-y">
		{#each details as { label, value } (label)}
			<div class="grid gap-x-8 py-3 sm:grid-cols-3">
				<dt class="text-muted-foreground">{label()}</dt>
				<dd class="sm:col-span-2">{value()}</dd>
			</div>
		{/each}
	</dl>
</div>
