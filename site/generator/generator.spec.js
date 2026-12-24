import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { previewCss } from './components.mjs';
import { describe as describeDocument, pagePath, rewriteLinks } from './docs.mjs';
import { describeProps } from './props.mjs';

describe('documents', () => {
	it('maps files to pages, and leaves the rest to GitHub', () => {
		expect(pagePath('docs/how-to/README.md')).toBe('/docs/how-to');
		expect(pagePath('docs/tutorial/getting-started.md')).toBe('/docs/tutorial/getting-started');
		expect(pagePath('docs/project/README.md')).toBeNull();
		expect(pagePath('CHANGELOG.md')).toBeNull();
	});

	it('rewrites links between documents and to other files, but not in code', () => {
		const file = 'docs/how-to/browser.md';
		const blob = 'https://github.com/Senci/hermes-epeios/blob/main';
		expect(rewriteLinks('[a](modernize.md#top)', file)).toBe('[a](/docs/how-to/modernize#top)');
		expect(rewriteLinks('[a](../project/README.md)', file)).toBe(
			`[a](${blob}/docs/project/README.md)`
		);
		expect(rewriteLinks('[a](https://svelte.dev) [b](#c)', file)).toBe(
			'[a](https://svelte.dev) [b](#c)'
		);
		expect(rewriteLinks('<https://bun.sh>', file)).toBe('[https://bun.sh](https://bun.sh)');
		const fence = '```md\n[a](modernize.md)\n```';
		expect(rewriteLinks(fence, file)).toBe(fence);
	});

	it('takes the title from the first heading and insists on one', () => {
		const context = { order: 1, section: 'Guides' };
		expect(describeDocument('a.md', '# Use `x`\n\nText', context)).toMatchObject({
			title: 'Use x',
			description: 'Guides: Use x.'
		});
		expect(() => describeDocument('a.md', 'Text', context)).toThrow(/a\.md/);
	});
});

describe('props', () => {
	const path = (file) => join(import.meta.dirname, '../generated/lib/components', file);
	const files = ['ui/button/button.svelte', 'data-table.svelte', 'form-field.svelte'].map(path);
	const [button, table, field] = [...describeProps(files).values()];
	const prop = ({ props }, name) => props.find((item) => item.name === name);

	it('lists possible values and defaults', () => {
		expect(prop(button, 'variant').options).toContain('destructive');
		expect(prop(button, 'variant').default).toBe("'default'");
		expect(prop(button, 'ref')).toMatchObject({ type: 'HTMLElement | null', bindable: true });
		expect(button.inherits).toEqual(['HTMLButtonAttributes', 'HTMLAnchorAttributes']);
	});

	it('keeps type parameters, comments and what is required', () => {
		expect(prop(table, 'columns')).toMatchObject({
			type: 'DataTableColumn<Row>[]',
			required: true
		});
		expect(prop(table, 'pageSize')).toMatchObject({ default: '10', required: false });
		expect(prop(field, 'errors').description).toMatch(/server/);
		expect(field.picks).toContain('autocomplete');
	});
});

it('stops when the theme of the templates changes its form', () => {
	expect(() => previewCss('@import "tailwindcss";')).toThrow(/dark theme/);
});
