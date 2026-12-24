<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import FormField from '#lib/components/form-field.svelte';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { focusInvalid } from '#lib/focus-invalid.js';
	import { localized } from '#lib/navigation.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const message = $derived(
		form?.message ?? (page.url.searchParams.has('expired') ? m.auth_error_link() : undefined)
	);
</script>

<svelte:head><title>{m.auth_login()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.auth_login()}</h1>
{#if message}
	<Alert><AlertDescription>{message}</AlertDescription></Alert>
{/if}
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
	<FormField
		name="password"
		type="password"
		label={m.auth_password()}
		autocomplete="current-password"
		required
		errors={form?.errors?.password}
	/>
	<Button type="submit">{m.auth_login()}</Button>
</form>
<p class="flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm">
	<a class="underline underline-offset-4" href={resolve(localized('/forgot-password'))}>
		{m.auth_forgot()}
	</a>
	<a class="underline underline-offset-4" href={resolve(localized('/signup'))}>{m.auth_signup()}</a>
</p>
