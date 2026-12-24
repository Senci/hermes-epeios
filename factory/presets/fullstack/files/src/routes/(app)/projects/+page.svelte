<script lang="ts">
	import { enhance } from '$app/forms';
	import FormField from '#lib/components/form-field.svelte';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { focusInvalid } from '#lib/focus-invalid.js';
	import { m } from '#lib/paraglide/messages.js';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let heading: HTMLHeadingElement;
</script>

<svelte:head><title>{m.projects_title()} · {m.app_name()}</title></svelte:head>

<h1 bind:this={heading} tabindex="-1" class="text-3xl font-semibold tracking-tight">
	{m.projects_title()}
</h1>

{#if form?.message}
	<Alert class="mt-6"><AlertDescription>{form.message}</AlertDescription></Alert>
{/if}

<form
	method="POST"
	action="?/create"
	use:enhance={focusInvalid}
	class="mt-6 mb-8 grid max-w-sm gap-4"
>
	<FormField
		name="name"
		label={m.projects_name()}
		autocomplete="off"
		maxlength={80}
		required
		value={form?.name}
		errors={form?.errors?.name}
	/>
	<Button type="submit">{m.projects_create()}</Button>
</form>

{#if data.projects.length > 0}
	<ul class="divide-y rounded-lg border">
		{#each data.projects as project (project.id)}
			<li class="flex items-center justify-between gap-4 px-4 py-2">
				<span class="min-w-0 break-words">{project.name}</span>
				<form
					method="POST"
					action="?/delete"
					use:enhance={() =>
						async ({ update }) => {
							await update();
							// The button that had focus is gone.
							heading.focus();
						}}
				>
					<input type="hidden" name="id" value={project.id} />
					<Button
						type="submit"
						variant="ghost"
						size="icon"
						aria-label={m.projects_delete({ name: project.name })}
					>
						<Trash2 />
					</Button>
				</form>
			</li>
		{/each}
	</ul>
{:else}
	<p class="text-muted-foreground">{m.projects_empty()}</p>
{/if}
