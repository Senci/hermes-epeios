// Maintainer tool: moves factory/versions.json to the newest stable releases that are at least
// `quarantineDays` old. Fresh releases wait, because most malicious ones are pulled within days.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../factory/versions.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
const cutoff = Date.now() - data.quarantineDays * 86_400_000;
const parse = (version) => version.split('.').map(Number);
const compare = (a, b) => parse(a).reduce((order, part, index) => order || part - parse(b)[index], 0);

async function newest(name) {
	const response = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`);
	if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
	const { time, versions } = await response.json();
	const ceiling = data.ceilings[name]?.below;
	return Object.keys(versions)
		.filter((version) => /^\d+\.\d+\.\d+$/.test(version) && !versions[version].deprecated)
		.filter((version) => Date.parse(time[version]) <= cutoff)
		.filter((version) => !ceiling || compare(version, ceiling) < 0)
		.sort(compare)
		.at(-1);
}

const npmTools = { supabase: 'supabase', bun: 'bun' };
let changes = 0;
for (const [group, names] of [
	['packages', Object.fromEntries(Object.keys(data.packages).map((name) => [name, name]))],
	['tools', npmTools]
]) {
	for (const [key, name] of Object.entries(names)) {
		const version = await newest(name);
		if (version && version !== data[group][key]) {
			console.log(`${key}: ${data[group][key] || '(new)'} -> ${version}`);
			data[group][key] = version;
			changes += 1;
		}
	}
}
if (!process.argv.includes('--check')) writeFileSync(file, `${JSON.stringify(data, null, '\t')}\n`);
console.log(`${changes} changes.`);
