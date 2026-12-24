<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import FormField from '#lib/components/form-field.svelte';
	import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { focusInvalid } from '#lib/focus-invalid.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>{m.auth_reset()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.auth_reset()}</h1>
{#if form?.sent}
	<Alert>
		<AlertTitle>{m.auth_sent_title()}</AlertTitle>
		<AlertDescription>{m.auth_sent_reset()}</AlertDescription>
	</Alert>
{:else}
	<p class="text-muted-foreground">{m.auth_reset_text()}</p>
	<form method="POST" use:enhance={focusInvalid} class="grid gap-4">
		<FormField
			name="email"
			type="email"
			label={m.auth_email()}
			autocomplete="username"
			required
			value={form?.email}
			errors={form?.errors?.email}
		/>
		<Button type="submit">{m.auth_reset_submit()}</Button>
	</form>
{/if}
<p class="text-sm">
	<a class="underline underline-offset-4" href={resolve(localized('/login'))}>{m.auth_login()}</a>
</p>
