import { describe, expect, it } from 'vitest';
import { cn } from './utils.js';

describe('cn', () => {
	it('lets later classes win over conflicting earlier ones', () => {
		expect(cn('px-2 text-sm', 'px-4')).toBe('text-sm px-4');
	});

	it('drops falsy values', () => {
		expect(cn('flex', undefined, { hidden: false })).toBe('flex');
	});
});
