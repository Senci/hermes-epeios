import scenarios from '#generated/scenarios.json' with { type: 'json' };
import { m } from '#lib/paraglide/messages.js';

interface Texts {
	/** The skill that builds this kind of app, if it is not named like the preset. */
	skill?: string;
	name: string;
	text: () => string;
	/** Why there is no live demo. */
	why?: () => string;
}

const texts: Record<string, Texts> = {
	'ai-app': { name: 'AI app', text: m.scenario_ai_app, why: m.showcase_why_node },
	dashboard: { name: 'Dashboard', text: m.scenario_dashboard, why: m.showcase_why_dashboard },
	'desktop-app': { name: 'Desktop app', text: m.scenario_desktop_app, why: m.showcase_why_desktop },
	fullstack: { name: 'Full-stack app', text: m.scenario_fullstack, why: m.showcase_why_node },
	'hermes-desktop-app': {
		name: 'Hermes Desktop app',
		text: m.scenario_hermes_desktop_app,
		why: m.showcase_why_hermes
	},
	'interactive-tool': { name: 'Interactive tool', text: m.scenario_interactive_tool },
	'knowledge-base': { name: 'Knowledge base', text: m.scenario_knowledge_base },
	'pwa-app': { name: 'PWA', text: m.scenario_pwa_app, skill: 'pwa' },
	website: { name: 'Website', text: m.scenario_website }
};

// Made by showcase.mjs. Without it there are no pictures, and the pages say so.
const pictures: Record<string, string> = import.meta.glob('/showcase/*.png', {
	eager: true,
	query: '?url',
	import: 'default'
});

export interface Showcase extends Texts {
	id: string;
	skill: string;
	adapter: string | null;
	capabilities: string[];
	light?: string;
	dark?: string;
}

export const showcase: Showcase[] = scenarios.map(({ id, adapter, capabilities }) => {
	const own = texts[id];
	if (!own) throw new Error(`No text for the preset ${id}.`);
	return {
		skill: id,
		...own,
		id,
		adapter,
		capabilities,
		light: pictures[`/showcase/${id}-light.png`],
		dark: pictures[`/showcase/${id}-dark.png`]
	};
});

export const runs = ({ adapter, capabilities }: Pick<Showcase, 'adapter' | 'capabilities'>) => {
	if (!adapter) return m.runs_hermes();
	if (capabilities.includes('tauri')) return m.runs_desktop();
	return adapter === 'node' ? m.runs_node() : m.runs_static();
};
