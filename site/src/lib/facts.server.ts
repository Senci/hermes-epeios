import components from '#generated/components.json' with { type: 'json' };

export interface Prop {
	name: string;
	type: string;
	/** The possible values, if the type is a list of texts. */
	options?: string[];
	required: boolean;
	bindable: boolean;
	default?: string;
	description?: string;
}

export interface ComponentFacts {
	id: string;
	/** The module of the factory that brings the component. */
	module: string;
	kind: 'base' | 'capabilities' | 'presets';
	files: {
		path: string;
		/** Path in the repository. */
		source: string;
		code: string;
		props: Prop[];
		/** Types of other packages whose props are passed on. */
		inherits: string[];
		/** Single props that are passed on. */
		picks: string[];
	}[];
}

/** What the generator read from the components in factory/. */
export const facts = components as ComponentFacts[];
