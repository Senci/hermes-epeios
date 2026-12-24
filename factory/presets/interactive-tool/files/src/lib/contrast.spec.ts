import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from './contrast.js';

describe('parseHex', () => {
	it.each([
		['#1A5FB4', '#1a5fb4'],
		[' abc ', '#aabbcc'],
		['#000', '#000000']
	])('reads %j as %s', (input, expected) => {
		expect(parseHex(input)).toBe(expected);
	});

	it.each(['', '#', '#12', '#1234', '#12345g', 'red'])('rejects %j', (input) => {
		expect(parseHex(input)).toBeUndefined();
	});
});

describe('contrastRatio', () => {
	it.each([
		['#000000', '#ffffff', 21],
		['#777777', '#ffffff', 4.48],
		['#767676', '#ffffff', 4.54],
		['#ff0000', '#ffffff', 4.0],
		['#1a5fb4', '#1a5fb4', 1]
	])('of %s on %s is %d', (first, second, expected) => {
		expect(contrastRatio(first, second)).toBeCloseTo(expected, 2);
		expect(contrastRatio(second, first)).toBe(contrastRatio(first, second));
	});
});
