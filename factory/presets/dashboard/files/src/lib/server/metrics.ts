// SAMPLE DATA. This is the only place to replace: keep the types, and let `loadMetrics` ask your
// database or API. The pages do not know where the figures come from.

export const ranges = [7, 30, 90] as const;
export type Range = (typeof ranges)[number];

export type Order = {
	id: string;
	day: string;
	customer: string;
	status: 'paid' | 'open' | 'refunded';
	total: number;
};
type Totals = { revenue: number; orders: number; average: number; customers: number };
export type Metrics = {
	current: Totals;
	previous: Totals;
	daily: { day: string; revenue: number; previous: number }[];
	orders: Order[];
};

export function loadMetrics(range: Range): Promise<Metrics> {
	const current = days.slice(-range);
	const previous = days.slice(-2 * range, -range);
	return Promise.resolve({
		current: totals(current),
		previous: totals(previous),
		daily: current.map(({ day, revenue }, index) => ({
			day,
			revenue,
			previous: previous[index]?.revenue ?? 0
		})),
		orders: current.flatMap(({ orders }) => orders).reverse()
	});
}

type Day = { day: string; revenue: number; customers: number; orders: Order[] };

function totals(period: Day[]): Totals {
	const revenue = period.reduce((sum, { revenue }) => sum + revenue, 0);
	const orders = period.reduce((sum, { orders }) => sum + orders.length, 0);
	const customers = period.reduce((sum, { customers }) => sum + customers, 0);
	return { revenue, orders, average: orders ? revenue / orders : 0, customers };
}

const names = [
	'Aylin Kaya',
	'Ben Vogt',
	'Chiara Conti',
	'David Okafor',
	'Emma Lind',
	'Jonas Weber'
];

/** The same numbers on every start, so tests and screenshots do not change. */
function sample(): Day[] {
	let seed = 7;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	let number = 1000;

	return Array.from({ length: 180 }, (_, index) => {
		const date = new Date(Date.UTC(2026, 0, 2 + index));
		const day = date.toISOString().slice(0, 10);
		const weekend = date.getUTCDay() % 6 === 0;
		const count = Math.round((weekend ? 2 : 5) + index / 60 + random() * 3);
		const orders = Array.from({ length: count }, (): Order => {
			const status = random();
			return {
				id: `A-${++number}`,
				day,
				customer: names[Math.floor(random() * names.length)] ?? '',
				status: status < 0.8 ? 'paid' : status < 0.94 ? 'open' : 'refunded',
				total: Math.round(2000 + random() * 18000) / 100
			};
		});
		const revenue = orders.reduce((sum, { total }) => sum + total, 0);
		return { day, revenue, customers: Math.round(count * random() * 0.6), orders };
	});
}

const days = sample();
