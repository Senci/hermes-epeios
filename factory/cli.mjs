import { homedir } from 'node:os';
import { basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { add, create } from './lib/apply.mjs';
import { TOPICS, audit } from './lib/audit.mjs';
import { FactoryError, factoryVersion, loadModules, slug } from './lib/compose.mjs';
import { inspect, printable } from './lib/project.mjs';

const USAGE = `epeios ${factoryVersion}

  list                              presets, capabilities and adapters
  create <dir> --preset <id>        write a new project (never installs or runs anything)
      --with a,b  --without a,b     change the preset's capabilities
      --adapter node|static         change the deployment target
      --locales en,de               first one is the base locale
      --name <slug>                 defaults to the directory name
  add <capability...> [--dir .]     extend an existing SvelteKit 3 project
  inspect [dir]                     facts about an existing project
  audit [dir] [--topic <t>]         static findings; exit code 1 when there are errors
                                    topics: ${TOPICS.join(', ')}

  --dry-run  show what create/add would write      --json  machine-readable output
`;

// Command: how many directories it takes, and its options. Anything else is refused: a typo must not go unnoticed.
const ACCEPTS = {
	list: [0, 'json'],
	create: [1, 'preset', 'with', 'without', 'adapter', 'locales', 'name', 'dry-run', 'json'],
	add: [Infinity, 'dir', 'dry-run', 'json'],
	inspect: [1, 'json'],
	audit: [1, 'topic', 'json']
};

const list = (value) => (value ? value.split(',').map((item) => item.trim()).filter(Boolean) : []);
// A shell leaves `~` alone inside quotes, and a setting may contain it.
const place = (path) => resolve(path.replace(/^~(?=$|[\\/])/, homedir));
// JSON leaves some characters alone that `printable` escapes. As \uXXXX they stay valid JSON.
const json = (value) =>
	JSON.stringify(value, null, 2).replace(/[\x7f-\x9f\p{Cf}\p{Zl}\p{Zp}]/gu, (char) =>
		char.split('').map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`).join('')
	);
const print = (value) => console.log(typeof value === 'string' ? value : json(value));

function reportPlan(verb, result, values) {
	if (values.json) return print(result);
	const files = result.created ?? result.written;
	print(`${values['dry-run'] ? 'Would write' : verb} ${files.length} files. Capabilities: ${result.capabilities.join(', ') || 'none'}.`);
	if (result.written) for (const file of files) print(`  ${file}`);
	for (const { path, reason, lines } of result.manual ?? []) print(`\nMERGE BY HAND ${printable(path)}\n${printable(reason)}${lines ? `\n${lines}` : ''}`);
	for (const step of result.setup ?? []) print(`\nSET UP BY HAND ${step}`);
	if (result.untranslated?.length) print(`Needs translation (English copy for now): messages/{${result.untranslated.join(',')}}.json`);
	if (result.adaptTests?.length) print(`Skipped until you adapt them (they expect English first and German second, see playwright.config.ts): ${result.adaptTests.join(', ')}`);
	if (!values['dry-run']) print(result.owned === false ? `\nNext: ${result.packageManager} install, then your own checks. Both run the project's code.` : '\nNext: bun install && bun run verify');
}

const commands = {
	list(_, values) {
		const modules = [...loadModules().values()];
		const pick = (kind) => modules.filter((module) => module.kind === kind);
		if (values.json) {
			return print(modules.filter((m) => m.kind !== 'base').map(({ id, kind, summary, capabilities, requires, adapter, experimental }) => ({ id, kind, summary, capabilities, requires, adapter, experimental })));
		}
		print('Presets');
		for (const m of pick('presets')) print(`  ${m.id.padEnd(20)} ${m.summary} [${[m.adapter, ...m.capabilities].filter(Boolean).join(', ')}]`);
		print('\nCapabilities');
		for (const m of pick('capabilities')) print(`  ${m.id.padEnd(20)} ${m.summary}${m.experimental ? ' (experimental)' : ''}${m.requires ? ` [needs ${m.requires.join(', ')}]` : ''}`);
		print('\nAdapters');
		for (const m of pick('adapters')) print(`  ${m.id.padEnd(20)} ${m.summary}`);
	},
	create([dir], values) {
		if (!dir || !values.preset) throw new FactoryError('create needs a directory and --preset. See "list".');
		const target = place(dir);
		const options = {
			name: values.name ?? slug(basename(target)),
			preset: values.preset,
			capabilities: list(values.with),
			without: list(values.without),
			adapter: values.adapter,
			locales: values.locales === undefined ? undefined : list(values.locales)
		};
		reportPlan('Wrote', create(target, options, { dryRun: values['dry-run'] }), values);
	},
	add(ids, values) {
		const names = ids.flatMap(list);
		if (names.length === 0) throw new FactoryError('add needs at least one capability. See "list".');
		reportPlan('Wrote', add(place(values.dir ?? '.'), names, { dryRun: values['dry-run'] }), values);
	},
	inspect([dir = '.']) {
		print(inspect(place(dir)));
	},
	audit([dir = '.'], values) {
		if (values.topic && !TOPICS.includes(values.topic)) throw new FactoryError(`Unknown topic "${values.topic}". Known: ${TOPICS.join(', ')}.`);
		const findings = audit(place(dir)).filter((finding) => !values.topic || finding.topic === values.topic);
		if (values.json) print(findings);
		else {
			for (const f of findings) print(`${f.severity.toUpperCase().padEnd(5)} ${printable(f.file)}:${f.line} [${f.topic}/${f.id}] ${printable(f.message)}`);
			const errors = findings.filter((f) => f.severity === 'error').length;
			print(`${errors} errors, ${findings.length - errors} warnings.`);
		}
		return findings.some((finding) => finding.severity === 'error') ? 1 : 0;
	}
};

export function main(argv) {
	try {
		const { values, positionals } = parseArgs({
			args: argv,
			allowPositionals: true,
			options: {
				preset: { type: 'string' },
				with: { type: 'string' },
				without: { type: 'string' },
				adapter: { type: 'string' },
				locales: { type: 'string' },
				name: { type: 'string' },
				dir: { type: 'string' },
				topic: { type: 'string' },
				json: { type: 'boolean' },
				'dry-run': { type: 'boolean' },
				help: { type: 'boolean', short: 'h' }
			}
		});
		const [command, ...rest] = positionals;
		if (values.help || !command) return print(USAGE), 0;
		if (!Object.hasOwn(commands, command)) throw new FactoryError(`Unknown command "${command}". See --help.`);
		const [places, ...accepted] = ACCEPTS[command];
		if (rest.length > places) throw new FactoryError(`Unexpected "${rest[places]}" after "${command}".`);
		for (const option of Object.keys(values)) {
			if (!accepted.includes(option)) throw new FactoryError(`"${command}" has no option --${option}. It takes ${accepted.map((name) => `--${name}`).join(', ')}.`);
		}
		return commands[command](rest, values) ?? 0;
	} catch (error) {
		// `syscall`: the file system refused, for example for lack of permission. The message says what and where.
		if (!(error instanceof FactoryError) && !error.syscall && !error.code?.startsWith('ERR_PARSE_ARGS')) throw error;
		// Messages quote versions and names from the project.
		console.error(`epeios: ${printable(error.message)}`);
		return 2;
	}
}
