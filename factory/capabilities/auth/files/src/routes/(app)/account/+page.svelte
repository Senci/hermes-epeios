<script lang="ts">
	import { enhance } from '$app/forms';
	import FormField from '#lib/components/form-field.svelte';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { focusInvalid } from '#lib/focus-invalid.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const message = $derived(form?.changed ? m.auth_password_changed() : form?.message);
</script>

<svelte:head><title>{m.auth_account()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.auth_account()}</h1>
<p class="mt-2 break-words text-muted-foreground">
	{m.auth_signed_in_as({ email: data.user?.email ?? '' })}
</p>

<h2 class="mt-8 mb-4 text-xl font-semibold">{m.auth_password_change()}</h2>
<form method="POST" action="?/password" use:enhance={focusInvalid} class="grid max-w-sm gap-4">
	{#if message}
		<Alert><AlertDescription>{message}</AlertDescription></Alert>
	{/if}
	<!-- Tells password managers which account this is. -->
	<input name="username" autocomplete="username" value={data.user?.email} readonly hidden />
	{#if data.askCurrent}
		<FormField
			name="current"
			type="password"
			label={m.auth_password_current()}
			autocomplete="current-password"
			required
			errors={form?.errors?.current}
		/>
	{/if}
	<FormField
		name="password"
		type="password"
		label={m.auth_password_new()}
		hint={m.auth_password_hint()}
		autocomplete="new-password"
		minlength={8}
		maxlength={72}
		required
		errors={form?.errors?.password}
	/>
	<Button type="submit">{m.auth_password_change()}</Button>
</form>
