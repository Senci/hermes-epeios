// Writes generated/: the components as the generator delivers them, facts about them, the documentation and the cover.
// The sources are factory/ and docs/ of this repository. Nothing in generated/ is edited or committed.
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { compose, loadModules, versions } from '../factory/lib/compose.mjs';
import { composeComponents, describeComponents, scenarios } from './generator/components.mjs';
import { collectDocs } from './generator/docs.mjs';

const site = import.meta.dirname;
const repository = resolve(site, '..');
const target = join(site, 'generated');

const write = (path, content) => {
	mkdirSync(dirname(join(target, path)), { recursive: true });
	writeFileSync(join(target, path), content);
};
const json = (value) => `${JSON.stringify(value, null, '\t')}\n`;

rmSync(target, { recursive: true, force: true });
const modules = [...loadModules().values()];
const { files, components } = composeComponents({ compose, modules, site, repository });
for (const [path, content] of files) write(path, content);
// Needs the files above on disk, because TypeScript resolves the imports of the components.
write('components.json', json(describeComponents(components, target)));
write('scenarios.json', json(scenarios(modules)));
write('versions.json', json(versions));
copyFileSync(join(repository, 'docs/assets/cover.jpg'), join(target, 'cover.jpg'));
for (const [path, content] of collectDocs(repository)) write(`docs/en/${path}`, content);
