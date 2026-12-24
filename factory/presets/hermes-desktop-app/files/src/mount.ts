import { createElement, useEffect, useRef, type ReactNode } from 'react';
import { mount, unmount, type Component } from 'svelte';

/**
 * Wraps a Svelte component for the React-based host. The shadow root keeps styles apart, while the
 * theme's CSS variables still reach the component. Svelte adds its styles to that root, so they
 * disappear with it.
 */
export function svelteView<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props
): () => ReactNode {
	function SvelteView() {
		const element = useRef<HTMLDivElement>(null);
		useEffect(() => {
			const outer = element.current;
			if (!outer) return;
			// React may run the effect twice, and the first cleanup finishes after the second mount:
			// reuse the shadow root, but give every mount its own container.
			const root = outer.shadowRoot ?? outer.attachShadow({ mode: 'open' });
			const target = root.appendChild(document.createElement('div'));
			target.style.height = '100%';
			const instance = mount(component, { target, props });
			return () => {
				void unmount(instance).then(() => target.remove());
			};
		}, []);
		return createElement('div', { ref: element, className: 'h-full', style: { height: '100%' } });
	}
	return () => createElement(SvelteView);
}
