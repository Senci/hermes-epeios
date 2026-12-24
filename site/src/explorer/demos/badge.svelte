<script lang="ts">
	import { Badge } from '#generated/lib/components/ui/badge/index.js';
	import type { DemoProps } from '../controls.js';
	import type { badge } from '../interface.js';

	let { values }: DemoProps<typeof badge> = $props();
</script>

<div class="text-center">
	<Badge variant={values.variant} href={values.href || undefined}>{values.label}</Badge>
</div>
