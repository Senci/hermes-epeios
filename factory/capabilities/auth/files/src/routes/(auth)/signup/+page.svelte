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

<svelte:head><title>{m.auth_signup()} · {m.app_name()}</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">{m.auth_signup()}</h1>
{#if form?.sent}
	<Alert>
		<AlertTitle>{m.auth_sent_title()}</AlertTitle>
		<AlertDescription>{m.auth_sent_signup()}</AlertDescription>
	</Alert>
{:else}
	{#if form?.message}
		<Alert><AlertDescription>{form.message}</AlertDescription></Alert>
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
			hint={m.auth_password_hint()}
			autocomplete="new-password"
			minlength={8}
			maxlength={72}
			required
			errors={form?.errors?.password}
		/>
		<Button type="submit">{m.auth_signup()}</Button>
	</form>
{/if}
<p class="text-sm">
	<a class="underline underline-offset-4" href={resolve(localized('/login'))}>{m.auth_login()}</a>
</p>
