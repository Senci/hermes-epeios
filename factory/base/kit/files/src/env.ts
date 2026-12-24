import { defineEnvVars } from '@sveltejs/kit/env';
@@env.imports@@

// Every environment variable is declared here, validated at startup and typed on import.
// Import from '$app/env/private' on the server, or '$app/env/public' when `public: true`.
export const variables = defineEnvVars({
	@@env.variables@@
});
