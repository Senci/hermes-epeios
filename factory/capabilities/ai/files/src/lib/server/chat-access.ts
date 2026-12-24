import type { RequestEvent } from '@sveltejs/kit';
@@ai.access-imports@@

type Guard = (event: RequestEvent) => boolean;

/** Every answer costs money or computing time, so the chat is closed unless this returns true. */
@@ai.access@@
