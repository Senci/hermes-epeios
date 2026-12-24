import {
	PALETTE_AREA,
	ROUTES_AREA,
	SIDEBAR_NAV_AREA,
	host,
	type PluginContext
} from '@hermes/plugin-sdk';
import App from './App.svelte';
import { svelteView } from './mount.js';

const id = '{{name}}'; // must match plugin.yaml
const title = '{{title}}';
const path = `/${id}`;

export default {
	id,
	name: title,
	register(ctx: PluginContext) {
		const page = svelteView(App, { host, storage: ctx.storage });
		ctx.register({ id: 'page', area: ROUTES_AREA, data: { path }, render: page });
		ctx.register({
			id: 'nav',
			area: SIDEBAR_NAV_AREA,
			data: { path, label: title, codicon: 'extensions' }
		});
		ctx.register({
			id: 'open',
			area: PALETTE_AREA,
			data: { id: `${id}.open`, label: `Open ${title}`, run: () => host.navigate(path) }
		});
	}
};
