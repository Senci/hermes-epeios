// The part of the SDK this plugin uses. Extend it from the Hermes documentation:
// https://hermes-agent.nousresearch.com/docs/developer-guide/desktop-plugin-sdk
declare module '@hermes/plugin-sdk' {
	import type { ReactNode } from 'react';

	/** A nanostore. It follows the Svelte store contract, so `$gateway` works in components. */
	export interface Atom<T> {
		get(): T;
		subscribe(run: (value: T) => void): () => void;
	}

	export const host: {
		state: { gateway: Atom<string>; cwd: Atom<string | null> };
		navigate(path: string): void;
		notify(notice: { kind: 'info' | 'success' | 'error'; message: string }): void;
	};

	export interface PluginContext {
		register(contribution: {
			id: string;
			area: string;
			title?: string;
			data?: unknown;
			render?: () => ReactNode;
		}): () => void;
		storage: {
			get<T>(key: string, fallback: T): T;
			set(key: string, value: unknown): void;
		};
	}

	export const ROUTES_AREA: string;
	export const SIDEBAR_NAV_AREA: string;
	export const PALETTE_AREA: string;
}
