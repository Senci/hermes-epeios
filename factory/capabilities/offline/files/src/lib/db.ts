import { Dexie, type EntityTable } from 'dexie';

export interface Item {
	id: number;
	text: string;
	done: boolean;
	createdAt: Date;
}

export const db = new Dexie('{{name}}') as Dexie & { items: EntityTable<Item, 'id'> };

// Lists only the primary key and indexed fields. Never edit a released version, add the next one.
db.version(1).stores({ items: '++id, createdAt' });

/** Asks the browser not to delete the data when space runs low. Resolves to whether it agreed. */
export async function requestPersistence(): Promise<boolean> {
	if (!navigator.storage?.persist) return false;
	return (await navigator.storage.persisted()) || navigator.storage.persist();
}
