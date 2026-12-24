#!/usr/bin/env node
// Entry point for every skill. Finds the plugin root by its manifest, so it works from any harness.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

let root = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(root, 'plugin.json'))) {
	if (dirname(root) === root) {
		console.error('epeios: plugin.json not found. Install the whole plugin, not a single skill.');
		process.exit(1);
	}
	root = dirname(root);
}
const { main } = await import(pathToFileURL(join(root, 'factory', 'cli.mjs')).href);
process.exitCode = main(process.argv.slice(2));
