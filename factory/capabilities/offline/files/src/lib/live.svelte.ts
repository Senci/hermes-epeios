import { liveQuery } from 'dexie';

/**
 * The result of a Dexie query, kept up to date across tabs. Call it while a component initialises:
 *
 *     const items = live(() => db.items.toArray());
 *     items.current // undefined until the first result
 *
 * Nothing runs on the server, where there is no database.
 */
export function live<T>(query: () => T | Promise<T>) {
	let current = $state.raw<T>();
	let error = $state.raw<unknown>();

	$effect(() => {
		const subscription = liveQuery(query).subscribe({
			next(value) {
				current = value;
				error = undefined;
			},
			error(reason) {
				error = reason;
			}
		});
		return () => subscription.unsubscribe();
	});

	return {
		get current() {
			return current;
		},
		/** Set when the database cannot be opened, for example because storage is blocked. */
		get error() {
			return error;
		}
	};
}
