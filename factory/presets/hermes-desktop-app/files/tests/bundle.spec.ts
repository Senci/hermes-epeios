import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const bundle = readFileSync('desktop/plugin.js', 'utf8');

it('imports only what Hermes Desktop provides', () => {
	const imports = [...bundle.matchAll(/^import\s[^'"]*['"]([^'"]+)['"]/gm)].map(
		(match) => match[1]
	);
	expect(new Set(imports)).toEqual(new Set(['@hermes/plugin-sdk', 'react']));
});

it('stays inside the surface the plugin catalog accepts', () => {
	expect(bundle).not.toMatch(/\beval\(|new Function\(|\bimport\(|hermesDesktop/);
	expect(bundle).not.toContain('process.env');
});
