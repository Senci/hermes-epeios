import * as blocks from './blocks.js';
import type { Entry } from './controls.js';
import * as basics from './interface.js';

export const entries: Entry[] = [...Object.values(basics), ...Object.values(blocks)].sort((a, b) =>
	a.id < b.id ? -1 : 1
);
