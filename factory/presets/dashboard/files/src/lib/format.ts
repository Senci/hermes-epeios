import { getLocale } from '#lib/paraglide/runtime.js';

/** Days travel as `2026-06-30`. Read as local time, they stay the same day in every time zone. */
export const toDate = (day: string) => new Date(`${day}T00:00`);

export const formatDate = (
	date: Date,
	options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }
) => new Intl.DateTimeFormat(getLocale(), options).format(date);

export const formatNumber = (value: number, options?: Intl.NumberFormatOptions) =>
	new Intl.NumberFormat(getLocale(), options).format(value);

export const formatCurrency = (value: number, options?: Intl.NumberFormatOptions) =>
	formatNumber(value, { style: 'currency', currency: 'EUR', ...options });
