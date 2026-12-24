import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import pins from '#generated/versions.json' with { type: 'json' };
import manifest from '#package.json' with { type: 'json' };
import { facts } from '#lib/facts.server.js';
import { defaults, readValues, writeValues, type Values } from './controls.js';
import { entries } from './entries.js';

const demos = Object.keys(import.meta.glob('./demos/*.svelte'));

describe('explorer', () => {
	it('has an entry and a demo for every component in factory/', () => {
		const components = facts.map(({ id }) => id);
		expect(entries.map(({ id }) => id)).toEqual(components);
		expect(demos.sort()).toEqual(components.map((id) => `./demos/${id}.svelte`));
	});

	describe.each(entries.map((entry) => [entry.id, entry] as const))('%s', (id, entry) => {
		const props = facts.find((component) => component.id === id)?.files.flatMap((f) => f.props);

		it('offers only props that exist, with all their values', () => {
			const claimed = Object.entries(entry.controls).filter(([, control]) => !control.about);
			for (const [name, control] of claimed) {
				const options = props?.find((prop) => prop.name === name)?.options;
				if (control.kind !== 'select' || !options) continue;
				expect([...control.options].sort(), name).toEqual([...options].sort());
			}
			const known = props?.map(({ name }) => name);
			expect(claimed.filter(([name]) => !known?.includes(name))).toEqual([]);
		});

		it('has examples that survive the way through the address', () => {
			expect(entry.examples[0]?.values).toEqual({});
			for (const { name, values } of entry.examples) {
				const state = { ...defaults(entry), ...values } as Values;
				expect(Object.keys(state), name).toEqual(Object.keys(entry.controls));
				expect(readValues(entry, writeValues(entry, state)), name).toEqual(state);
				expect(entry.usage(state), name).not.toMatch(/undefined|\[object/);
			}
		});
	});

	it.each(entries.map((entry) => [entry.id, entry] as const))(
		'shows text from an address as text in the code of %s',
		(_, entry) => {
			for (const text of ['{evil()}', '"{evil()}', "'+evil()+'", '\\', '</Button>{evil()}<b x="']) {
				const names = Object.keys(entry.controls).filter((name) => {
					return entry.controls[name]?.kind === 'text' || entry.controls[name]?.kind === 'anchor';
				});
				const values = Object.fromEntries(names.map((name) => [name, text]));
				const code = entry.usage({ ...defaults(entry), ...values });
				expect(JSON.stringify(parse(code, { modern: true }))).not.toContain('"name":"evil"');
			}
		}
	);

	it('takes no link to another place from an address', () => {
		const linked = entries.filter(({ controls }) => 'href' in controls);
		expect(linked.map(({ id }) => id)).toEqual(['badge', 'button']);
		for (const entry of linked) {
			for (const href of ['javascript:alert(1)', 'https://example.org', '//example.org', ' #a']) {
				expect(readValues(entry, new URLSearchParams({ href })).href).toBe('');
			}
			expect(readValues(entry, new URLSearchParams({ href: '#a' })).href).toBe('#a');
		}
	});

	it('ignores names and values in an address that a component does not know', () => {
		const button = entries.find(({ id }) => id === 'button')!;
		const query = new URLSearchParams('variant=rainbow&size=lg&onclick=alert(1)');
		expect(readValues(button, query)).toEqual({ ...defaults(button), size: 'lg' });
		const chart = entries.find(({ id }) => id === 'area-chart')!;
		for (const days of ['1e9', '-1', '', 'x']) {
			expect(readValues(chart, new URLSearchParams({ days })).days).toBe(14);
		}
	});
});

it('uses the versions the generator pins', () => {
	const known: Record<string, string> = pins.packages;
	const used: Record<string, string> = { ...manifest.dependencies, ...manifest.devDependencies };
	expect(used).toEqual(Object.fromEntries(Object.keys(used).map((name) => [name, known[name]])));
});
