import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { reference } from '../scripts/build-reference.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('the reference matches the code (run scripts/build-reference.mjs)', () => {
	assert.equal(readFileSync(join(root, 'docs/reference/README.md'), 'utf8'), reference());
});

test('relative links in the documentation lead somewhere', () => {
	const pages = ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', ...readdirSync(join(root, 'docs'), { recursive: true }).map((path) => join('docs', path))];
	for (const page of pages.filter((path) => path.endsWith('.md'))) {
		for (const [, target] of readFileSync(join(root, page), 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)/g)) {
			assert.ok(existsSync(join(root, dirname(page), target)), `${page}: ${target}`);
		}
	}
});
