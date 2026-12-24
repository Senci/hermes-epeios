export type Value = string | number | boolean;

/** `about` marks a control that is no prop of the component, and says what it changes. */
export type Control<T extends Value = Value> = { value: T; about?: string } & (
	| { kind: 'select'; options: readonly T[] }
	| { kind: 'text' | 'toggle' | 'anchor' }
	| { kind: 'number'; min: number; max: number }
);
export type Controls = Record<string, Control>;
export type ValuesOf<C extends Controls> = {
	[Name in keyof C]: C[Name] extends Control<infer T> ? T : never;
};
export type Values = Record<string, Value>;

export const select = <const T extends string>(
	options: readonly T[],
	value: NoInfer<T>,
	about?: string
): Control<T> => ({ kind: 'select', options, value, about });
export const text = (value: string, about?: string): Control<string> => ({
	kind: 'text',
	value,
	about
});
/** Where a link leads. An address can only set a place on the page, or anyone could send visitors elsewhere from here. */
export const anchor = (value: string, about?: string): Control<string> => ({
	kind: 'anchor',
	value,
	about
});
export const toggle = (value: boolean, about?: string): Control<boolean> => ({
	kind: 'toggle',
	value,
	about
});
export const number = (
	value: number,
	{ min, max }: { min: number; max: number },
	about?: string
): Control<number> => ({ kind: 'number', value, min, max, about });

export interface Entry<C extends Controls = Controls> {
	/** Folder or file name of the component in factory/. */
	id: string;
	group: 'interface' | 'blocks';
	name: { en: string; de: string };
	summary: { en: string; de: string };
	/** Path data on a 96 x 56 sheet: the outline, and the part that is drawn in the accent colour. */
	sketch: [outline: string, accent?: string];
	controls: C;
	/** The first example is the starting point, with the values the controls name. */
	examples: { name: string; values: Partial<ValuesOf<C>> }[];
	/** Code that produces the given state. */
	usage(values: ValuesOf<C>): string;
	/** What replaces the server or the browser feature the component needs. */
	standIn?: string;
	/** Height of the preview in pixels, for components that fill or scroll the page. Others get what they need. */
	height?: number;
	keyboard: [key: string, effect: string][];
	accessibility: string[];
}

/** Only infers the types of the controls. */
export const defineEntry = <C extends Controls>(entry: Entry<C>) => entry;
/** The values a demo receives. */
export type DemoProps<E> = E extends Entry<infer C> ? { values: ValuesOf<C> } : never;

export const defaults = ({ controls }: Entry): Values =>
	Object.fromEntries(Object.entries(controls).map(([name, { value }]) => [name, value]));

function parseValue(control: Control, raw: string): Value {
	if (control.kind === 'toggle') return raw === 'true';
	if (control.kind === 'number') {
		const parsed = Number(raw);
		return raw && parsed >= control.min && parsed <= control.max ? parsed : control.value;
	}
	if (control.kind === 'select') return control.options.includes(raw) ? raw : control.value;
	if (control.kind === 'anchor' && !raw.startsWith('#')) return control.value;
	return raw.slice(0, 200);
}

/** Addresses come from other people: unknown names and values fall back to the defaults. */
export const readValues = (entry: Entry, query: URLSearchParams): Values =>
	Object.fromEntries(
		Object.entries(entry.controls).map(([name, control]) => {
			const raw = query.get(name);
			return [name, raw === null ? control.value : parseValue(control, raw)];
		})
	);

/** Only what differs from the defaults, so that addresses stay short. */
export const writeValues = (entry: Entry, values: Values): URLSearchParams =>
	new URLSearchParams(
		Object.entries(values)
			.filter(([name, value]) => value !== entry.controls[name]?.value)
			.map(([name, value]) => [name, String(value)])
	);

export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];
export const readTheme = (query: URLSearchParams): Theme =>
	themes.find((theme) => theme === query.get('theme')) ?? 'system';

const entities: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'"': '&quot;',
	'{': '&#123;'
};
/** Text for the markup of a usage example. It can come from the address, and readers copy the result into their code. */
export const escape = (text: string): string =>
	text.replace(/[&<"{]/g, (character) => entities[character] ?? character);

/** Attributes for a usage example. Leaves out what the component assumes anyway. */
export const attributes = (values: Values, assumed: Values = {}): string =>
	Object.entries(values)
		.filter(([name, value]) => value !== '' && value !== false && value !== assumed[name])
		.map(([name, value]) =>
			value === true
				? ` ${name}`
				: typeof value === 'number'
					? ` ${name}={${value}}`
					: ` ${name}="${escape(String(value))}"`
		)
		.join('');

/** From the page to the preview in the frame. */
export interface PreviewState {
	kind: 'epeios-state';
	values: Values;
	theme: Theme;
}
/** From the preview to the page. */
export interface PreviewSize {
	kind: 'epeios-size';
	/** The preview has just loaded and waits for its state. */
	first: boolean;
	height: number;
}
