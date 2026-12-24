import { describe, expect, it } from 'vitest';
import { safeNext } from './safe-next.js';

describe('safeNext', () => {
	it.each(['/projects', '/de/projects?page=2#list', '/'])('accepts the path %s', (path) => {
		expect(safeNext(path)).toBe(path);
	});

	it.each([
		null,
		'',
		'projects',
		'https://evil.example',
		'javascript:alert(1)',
		'//evil.example',
		'///evil.example',
		'/\\evil.example',
		'\\\\evil.example',
		'/\t/evil.example',
		'/.//evil.example',
		'/x/..//evil.example',
		'/de//evil.example',
		'/some/path/de//evil.example',
		'//'
	])('rejects %j', (value) => {
		expect(safeNext(value)).toBeNull();
	});
});
