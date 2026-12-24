<script lang="ts">
	import type { ComponentFacts } from '#lib/facts.server.js';
	import { m } from '#lib/paraglide/messages.js';

	let { file }: { file: Pick<ComponentFacts['files'][number], 'props' | 'inherits' | 'picks'> } =
		$props();

	const described = $derived(file.props.some(({ description }) => description));
	const titles = $derived([
		m.props_name(),
		m.props_type(),
		m.props_default(),
		...(described ? [m.props_description()] : [])
	]);
	const cell = 'block py-0.5 md:table-cell md:py-2 md:pe-4 md:align-top';
	const type = [cell, 'font-mono text-[0.8125rem] wrap-anywhere'];
</script>

{#if file.props.length > 0}
	<!-- Below 768 pixels each row becomes a block; the roles keep it a table for screen readers. -->
	<!-- svelte-ignore a11y_no_redundant_roles -->
	<table role="table" class="block w-full border-t text-start text-sm md:table">
		<thead role="rowgroup" class="sr-only md:not-sr-only md:table-header-group">
			<tr role="row" class="border-b text-muted-foreground">
				{#each titles as title (title)}
					<th role="columnheader" scope="col" class="py-2 pe-4 text-start font-normal first:w-44">
						{title}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody role="rowgroup" class="block md:table-row-group">
			{#each file.props as prop (prop.name)}
				<tr role="row" class="block border-b py-2 md:table-row md:py-0">
					<th role="rowheader" scope="row" class={[cell, 'text-start font-normal']}>
						<code class="font-mono font-semibold">{prop.name}</code>
						{#if prop.required}
							<span class="ms-1 text-xs text-muted-foreground">{m.props_required()}</span>
						{/if}
						{#if prop.bindable}
							<span class="ms-1 text-xs text-muted-foreground">{m.props_bindable()}</span>
						{/if}
					</th>
					<td role="cell" class={type}>{prop.type}</td>
					<td role="cell" class={type}>{prop.default ?? ''}</td>
					{#if described}
						<td role="cell" lang="en" class={[cell, 'text-pretty']}>{prop.description}</td>
					{/if}
				</tr>
			{/each}
		</tbody>
	</table>
{:else}
	<p class="text-sm text-muted-foreground">{m.props_none()}</p>
{/if}
{#if file.inherits.length > 0 || file.picks.length > 0}
	<p class="mt-2 text-sm text-muted-foreground">
		{file.inherits.length > 0 ? m.props_inherits() : m.props_picks()}
		<code class="font-mono wrap-anywhere text-foreground">
			{[...file.inherits, ...file.picks].join(', ')}
		</code>
	</p>
{/if}
