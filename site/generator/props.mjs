import { readFileSync } from 'node:fs';
import { parse } from 'svelte/compiler';
import ts from 'typescript';

const FLAGS =
	ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType;

/**
 * The scripts of a component as TypeScript. The instance script goes into a function, which can carry the type
 * parameters of `generics`; imports have to stay outside of it.
 */
function toTypeScript(code) {
	const { module, instance } = parse(code, { modern: true });
	const text = ({ start, end }) => code.slice(start, end);
	if (!instance) return '';
	const generics = instance.attributes.find(({ name }) => name === 'generics');
	const parameters = generics ? `<${text(generics.value[0])}>` : '';
	const isImport = ({ type }) => type === 'ImportDeclaration';
	const { body } = instance.content;
	return [
		module ? text(module.content) : '',
		...body.filter(isImport).map(text),
		`export function component${parameters}() {`,
		// Comments carry the descriptions of the props, so the gaps between statements are kept.
		code.slice(body.findLast(isImport)?.end ?? instance.content.start, instance.content.end),
		'}'
	].join('\n');
}

function findProps(node) {
	if (
		ts.isVariableDeclaration(node) &&
		node.initializer &&
		ts.isCallExpression(node.initializer) &&
		node.initializer.expression.getText() === '$props'
	) {
		return node;
	}
	return ts.forEachChild(node, findProps);
}

/** `$bindable(x)` and `x` both mean: x unless the caller passes something. */
function defaultOf(element) {
	const { initializer } = element;
	const bindable =
		initializer &&
		ts.isCallExpression(initializer) &&
		initializer.expression.getText() === '$bindable';
	const value = bindable ? initializer.arguments[0] : initializer;
	const text = value?.getText();
	return { bindable: Boolean(bindable), default: text === 'undefined' ? undefined : text };
}

const isOwn = (declaration) => !declaration.getSourceFile().fileName.includes('/node_modules/');

/** Types from packages that the props build on, such as HTMLButtonAttributes. */
function inherited(checker, node, found = { types: new Set(), picked: new Set() }) {
	if (ts.isTypeReferenceNode(node)) {
		const name = node.typeName.getText();
		if (name === 'Pick') {
			const names = checker.getTypeFromTypeNode(node.typeArguments[1]);
			for (const type of names.isUnion() ? names.types : [names]) found.picked.add(type.value);
			return found;
		}
		let symbol = checker.getSymbolAtLocation(node.typeName);
		if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
		const declaration = symbol?.declarations?.[0];
		const isLibrary = declaration && !isOwn(declaration);
		if (isLibrary && !/\/typescript\/lib\//.test(declaration.getSourceFile().fileName)) {
			found.types.add(node.getText());
			return found;
		}
		if (declaration && !isLibrary && ts.isTypeAliasDeclaration(declaration)) {
			if (declaration.typeParameters === undefined) inherited(checker, declaration.type, found);
		}
		node.typeArguments?.forEach((argument) => inherited(checker, argument, found));
	} else if (ts.isIntersectionTypeNode(node) || ts.isUnionTypeNode(node)) {
		node.types.forEach((type) => inherited(checker, type, found));
	} else if (ts.isParenthesizedTypeNode(node)) {
		inherited(checker, node.type, found);
	}
	return found;
}

/** As written in the source, which is shorter than what the compiler makes of it. */
function typeText(checker, type, declarations) {
	const node = declarations.length === 1 && declarations[0].type;
	const names = node && checker.getSymbolAtLocation(node.types?.[0]?.typeName ?? node);
	// A type parameter of a helper, such as the element type of `ref`, says nothing to a reader.
	const isParameter = names && names.flags & ts.SymbolFlags.TypeParameter;
	const text =
		node && !isParameter ? node.getText() : checker.typeToString(type, node || undefined, FLAGS);
	const members = text.split(' | ').filter((member) => member !== 'undefined' && member !== 'null');
	return (
		members.join(' | ').replace(/import\('[^']+'\)\./g, '') +
		(/\bnull\b/.test(text) ? ' | null' : '')
	);
}

function describe(checker, sourceFile) {
	const declaration = findProps(sourceFile);
	if (!declaration?.type) return { props: [], inherits: [], picks: [] };

	const elements = new Map();
	if (ts.isObjectBindingPattern(declaration.name)) {
		for (const element of declaration.name.elements) {
			if (element.dotDotDotToken) continue;
			const key = element.propertyName ?? element.name;
			elements.set(ts.isStringLiteral(key) ? key.text : key.getText(), defaultOf(element));
		}
	}

	const props = [];
	for (const symbol of checker.getTypeFromTypeNode(declaration.type).getProperties()) {
		const element = elements.get(symbol.name);
		const declarations = symbol.declarations ?? [];
		if (!element && !declarations.some(isOwn)) continue;
		const optional = Boolean(symbol.flags & ts.SymbolFlags.Optional);
		const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
		const members = (type.isUnion() ? type.types : [type]).filter(
			(member) => !(member.flags & ts.TypeFlags.Undefined)
		);
		const literals = members.every((member) => member.isStringLiteral());
		props.push({
			name: symbol.name,
			type: literals
				? members.map(({ value }) => `'${value}'`).join(' | ')
				: typeText(checker, type, declarations),
			...(literals && { options: members.map((member) => member.value) }),
			required: !optional,
			// Declared by the component itself, not by a package or a shared helper.
			own: declarations.some((node) => node.getSourceFile() === sourceFile),
			bindable: element?.bindable ?? false,
			default: element?.default,
			// Shown as plain text.
			description:
				ts.displayPartsToString(symbol.getDocumentationComment(checker)).replaceAll('`', '') ||
				undefined
		});
	}
	const { types, picked } = inherited(checker, declaration.type);
	const listed = new Set(props.map(({ name }) => name));
	return {
		// Required ones first, then what is specific to the component, each in the order of the source.
		props: props
			.sort((a, b) => b.required - a.required || b.own - a.own)
			.map((prop) => ({ ...prop, own: undefined })),
		inherits: [...types],
		picks: [...picked].filter((name) => !listed.has(name))
	};
}

/** Props of each component file, read from its types. */
export function describeProps(paths) {
	const options = {
		strict: true,
		noEmit: true,
		skipLibCheck: true,
		target: ts.ScriptTarget.ESNext,
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		types: ['svelte']
	};
	const virtual = new Map(
		paths.map((path) => [
			`${path}.props.ts`.replaceAll('\\', '/'),
			toTypeScript(readFileSync(path, 'utf8'))
		])
	);
	const host = ts.createCompilerHost(options);
	const { fileExists, readFile, getSourceFile } = host;
	host.fileExists = (name) => virtual.has(name) || fileExists(name);
	host.readFile = (name) => virtual.get(name) ?? readFile(name);
	host.getSourceFile = (name, ...rest) =>
		virtual.has(name)
			? ts.createSourceFile(name, virtual.get(name), options.target, true)
			: getSourceFile(name, ...rest);
	const program = ts.createProgram([...virtual.keys()], options, host);
	const checker = program.getTypeChecker();
	return new Map(
		paths.map((path) => [
			path,
			describe(checker, program.getSourceFile(`${path}.props.ts`.replaceAll('\\', '/')))
		])
	);
}
