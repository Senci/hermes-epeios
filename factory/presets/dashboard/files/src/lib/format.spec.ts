import { afterEach, expect, it } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime.js';
import { formatCurrency, formatDate, toDate } from './format.js';

afterEach(() => overwriteGetLocale(() => '{{baseLocale}}'));

it('follows the current locale', () => {
	overwriteGetLocale(() => '{{baseLocale}}');
	const expected = new Intl.NumberFormat('{{baseLocale}}', { style: 'currency', currency: 'EUR' });
	expect(formatCurrency(1234.5)).toBe(expected.format(1234.5));
});

it('keeps the calendar day in every time zone', () => {
	expect(formatDate(toDate('2026-06-30'), { day: 'numeric' })).toContain('30');
});
