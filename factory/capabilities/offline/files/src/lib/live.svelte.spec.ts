import { beforeEach, expect, it } from 'vitest';
import { db } from './db.js';
import { live } from './live.svelte.js';

beforeEach(() => db.items.clear());

const add = (text: string) => db.items.add({ text, done: false, createdAt: new Date() });

function observe<T>(query: () => T | Promise<T>) {
	let result!: ReturnType<typeof live<T>>;
	const stop = $effect.root(() => {
		result = live(query);
	});
	return { result, stop };
}

it('follows changes to the table until it is destroyed', async () => {
	const { result, stop } = observe(() => db.items.orderBy('createdAt').toArray());
	expect(result.current).toBeUndefined();
	await expect.poll(() => result.current).toEqual([]);

	const id = await add('Milk');
	await expect.poll(() => result.current?.map(({ text }) => text)).toEqual(['Milk']);
	await db.items.update(id, { done: true });
	await expect.poll(() => result.current?.[0]?.done).toBe(true);

	stop();
	await db.items.delete(id);
	expect(result.current).toHaveLength(1);
});

it('reports a failing query', async () => {
	const { result, stop } = observe(() => Promise.reject(new Error('blocked')));
	await expect.poll(() => result.error).toBeInstanceOf(Error);
	stop();
});
