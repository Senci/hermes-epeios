// Stand-in for @hermes/plugin-sdk in the browser preview and in tests.
import type { Atom, PluginContext } from '@hermes/plugin-sdk';

function atom<T>(value: T): Atom<T> {
	return {
		get: () => value,
		subscribe(run) {
			run(value);
			return () => {};
		}
	};
}

export const host = {
	state: { gateway: atom('open'), cwd: atom<string | null>(null) },
	navigate: (path: string) => console.info('navigate', path),
	notify: (notice: { kind: string; message: string }) => console.info(notice.kind, notice.message)
};

export const ROUTES_AREA = 'routes';
export const SIDEBAR_NAV_AREA = 'sidebar.nav';
export const PALETTE_AREA = 'palette';

export type Contribution = Parameters<PluginContext['register']>[0];

export function createContext() {
	const contributions: Contribution[] = [];
	const values = new Map<string, unknown>();
	const ctx: PluginContext = {
		register(contribution) {
			contributions.push(contribution);
			return () => void contributions.splice(contributions.indexOf(contribution), 1);
		},
		storage: {
			get: <T>(key: string, fallback: T) => (values.has(key) ? (values.get(key) as T) : fallback),
			set: (key, value) => void values.set(key, value)
		}
	};
	return { ctx, contributions };
}
