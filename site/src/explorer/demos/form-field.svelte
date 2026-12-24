<script lang="ts">
	import FormField from '#generated/lib/components/form-field.svelte';
	import { Button } from '#generated/lib/components/ui/button/index.js';
	import type { DemoProps } from '../controls.js';
	import type { formField } from '../blocks.js';

	let { values }: DemoProps<typeof formField> = $props();

	let errors = $derived(values.errors ? [values.errors] : undefined);

	function check(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const input = event.currentTarget.querySelector('input');
		const value = input?.value ?? '';
		const problem =
			values.type === 'password'
				? value.length < 8 && 'Use at least 8 characters.'
				: values.type === 'email' && !value.includes('@') && 'Enter a valid email address.';
		errors = problem ? [problem] : undefined;
		if (problem) input?.focus();
	}
</script>

<!-- `novalidate`: the messages of the browser would come first. -->
<form novalidate onsubmit={check} class="mx-auto grid max-w-sm gap-4">
	<FormField
		name="field"
		label={values.label}
		type={values.type}
		hint={values.hint || undefined}
		autocomplete="off"
		{errors}
	/>
	<Button type="submit" class="w-fit">Submit</Button>
</form>
