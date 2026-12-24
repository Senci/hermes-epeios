import { anchor, attributes, defineEntry, escape, select, text, toggle } from './controls.js';

const variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;

export const alert = defineEntry({
	id: 'alert',
	group: 'interface',
	name: { en: 'Alert', de: 'Hinweis' },
	summary: {
		en: 'A message that stays on the page, for results and problems.',
		de: 'Eine Meldung, die auf der Seite stehen bleibt, für Ergebnisse und Probleme.'
	},
	sketch: ['M8 14h80v28H8zM30 24h34M30 32h46', 'M19 22v7M19 33v1'],
	controls: {
		variant: select(['default', 'destructive'], 'default'),
		title: text('Your changes are saved', 'Content of Alert.Title'),
		description: text('Everyone in the project can see them now.', 'Content of Alert.Description'),
		icon: toggle(true, 'An svg as first child'),
		action: toggle(false, 'A button in Alert.Action')
	},
	examples: [
		{ name: 'Message', values: {} },
		{
			name: 'Problem',
			values: {
				variant: 'destructive',
				title: 'The file could not be saved',
				description: 'There is no space left. Delete something, then try again.'
			}
		},
		{ name: 'With action', values: { action: true } },
		{ name: 'Title only', values: { icon: false, description: '' } }
	],
	usage: ({ variant, title, description, icon, action }) =>
		[
			`<Alert.Root${attributes({ variant }, { variant: 'default' })}>`,
			icon && '\t<Info aria-hidden="true" />',
			`\t<Alert.Title>${escape(title)}</Alert.Title>`,
			description && `\t<Alert.Description>${escape(description)}</Alert.Description>`,
			action &&
				'\t<Alert.Action>\n\t\t<Button size="xs" variant="outline">Undo</Button>\n\t</Alert.Action>',
			'</Alert.Root>'
		]
			.filter(Boolean)
			.join('\n'),
	keyboard: [],
	accessibility: [
		'The root has role="alert". Screen readers announce it at once when it is added to the page, but not reliably when it was there from the start.',
		'For news that can wait, pass role="status". Attributes you pass replace the built-in ones.',
		'The variant is only a colour. Say in the text that something went wrong.'
	]
});

export const badge = defineEntry({
	id: 'badge',
	group: 'interface',
	name: { en: 'Badge', de: 'Etikett' },
	summary: {
		en: 'A short label for a state or a category.',
		de: 'Eine kurze Beschriftung für einen Zustand oder eine Kategorie.'
	},
	sketch: ['M30 20h36a8 8 0 0 1 0 16H30a8 8 0 0 1 0-16z', 'M34 28h28'],
	controls: {
		variant: select(variants, 'default'),
		label: text('Shipped', 'Content of the badge'),
		href: anchor('')
	},
	examples: [
		{ name: 'Default', values: {} },
		{ name: 'Secondary', values: { variant: 'secondary', label: 'Draft' } },
		{ name: 'Outline', values: { variant: 'outline', label: 'Version 2' } },
		{ name: 'Destructive', values: { variant: 'destructive', label: 'Overdue' } },
		{ name: 'As a link', values: { variant: 'outline', label: '12 orders', href: '#orders' } }
	],
	usage: ({ label, ...props }) =>
		`<Badge${attributes(props, { variant: 'default' })}>${escape(label)}</Badge>`,
	keyboard: [['Enter', 'Follows the link, if the badge has an href.']],
	accessibility: [
		'Without href it is a span: plain text for screen readers, and nothing to focus.',
		'The colour carries no meaning for assistive technology, so the word has to.'
	]
});

export const button = defineEntry({
	id: 'button',
	group: 'interface',
	name: { en: 'Button', de: 'Schaltfläche' },
	summary: {
		en: 'Starts an action, or leads somewhere when it has an address.',
		de: 'Löst eine Aktion aus oder führt weiter, wenn sie eine Adresse hat.'
	},
	sketch: ['M18 16h60v24H18z', 'M34 28h28'],
	controls: {
		variant: select(variants, 'default'),
		size: select(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'], 'default'),
		label: text('Save changes', 'Content, or the accessible name of an icon button'),
		disabled: toggle(false),
		href: anchor('')
	},
	examples: [
		{ name: 'Default', values: {} },
		{ name: 'Outline', values: { variant: 'outline', label: 'Cancel' } },
		{ name: 'Destructive', values: { variant: 'destructive', label: 'Delete project' } },
		{ name: 'Icon only', values: { variant: 'outline', size: 'icon', label: 'Add a row' } },
		{ name: 'As a link', values: { variant: 'link', label: 'Read the guide', href: '#guide' } },
		{ name: 'Disabled', values: { disabled: true } }
	],
	usage({ label, ...props }) {
		const given = attributes(props, { variant: 'default', size: 'default' });
		return props.size.startsWith('icon')
			? `<Button${given} aria-label="${escape(label)}">\n\t<Plus />\n</Button>`
			: `<Button${given}>${escape(label)}</Button>`;
	},
	keyboard: [
		['Enter', 'Activates the button or follows the link.'],
		['Space', 'Activates the button. Links ignore it.']
	],
	accessibility: [
		'It is a native button with type="button", so it never submits a form by accident. Pass type="submit" where it should.',
		'With href it becomes a link. When disabled, the link loses its address, leaves the tab order and is announced as unavailable.',
		'A button that shows only an icon needs an aria-label.',
		'The smallest size is 24 pixels high, the minimum of WCAG 2.2. Prefer larger ones for touch.'
	]
});

export const card = defineEntry({
	id: 'card',
	group: 'interface',
	name: { en: 'Card', de: 'Karte' },
	summary: {
		en: 'Groups what belongs together, with an optional header and footer.',
		de: 'Fasst zusammen, was zusammengehört, bei Bedarf mit Kopf und Fuß.'
	},
	sketch: ['M20 6h56v44H20zM20 38h56M28 23h40M28 30h28', 'M28 14h22'],
	controls: {
		size: select(['default', 'sm'], 'default'),
		title: text('Backups', 'Content of Card.Title'),
		description: text('Every night at three', 'Content of Card.Description'),
		action: toggle(false, 'A button in Card.Action'),
		footer: toggle(true, 'Shows Card.Footer')
	},
	examples: [
		{ name: 'Complete', values: {} },
		{ name: 'With action', values: { action: true, footer: false } },
		{ name: 'Small', values: { size: 'sm', footer: false } }
	],
	usage: ({ size, title, description, action, footer }) =>
		[
			`<Card.Root${attributes({ size }, { size: 'default' })}>`,
			'\t<Card.Header>',
			`\t\t<Card.Title><h2>${escape(title)}</h2></Card.Title>`,
			description && `\t\t<Card.Description>${escape(description)}</Card.Description>`,
			action &&
				'\t\t<Card.Action><Button size="sm" variant="outline">Change</Button></Card.Action>',
			'\t</Card.Header>',
			'\t<Card.Content>The last backup finished without errors.</Card.Content>',
			footer && '\t<Card.Footer>Kept for 30 days</Card.Footer>',
			'</Card.Root>'
		]
			.filter(Boolean)
			.join('\n'),
	keyboard: [],
	accessibility: [
		'All parts are plain div and p elements without a role.',
		'Card.Title is not a heading. Put an h2 or h3 inside, so that the card appears in the outline of the page.'
	]
});

export const input = defineEntry({
	id: 'input',
	group: 'interface',
	name: { en: 'Input', de: 'Eingabefeld' },
	summary: {
		en: 'A field for one line of text, a number, a date or a file.',
		de: 'Ein Feld für eine Zeile Text, eine Zahl, ein Datum oder eine Datei.'
	},
	sketch: ['M10 18h76v20H10z', 'M18 23v10'],
	controls: {
		type: select(['text', 'email', 'password', 'number', 'date', 'search', 'file'], 'text'),
		placeholder: text('', 'An attribute of the native element'),
		disabled: toggle(false, 'An attribute of the native element'),
		invalid: toggle(false, 'Sets aria-invalid')
	},
	examples: [
		{ name: 'Text', values: {} },
		{ name: 'Date', values: { type: 'date' } },
		{ name: 'File', values: { type: 'file' } },
		{ name: 'Invalid', values: { type: 'email', invalid: true } },
		{ name: 'Disabled', values: { disabled: true } }
	],
	usage: ({ invalid, ...props }) =>
		`<Label for="field">Label</Label>\n<Input id="field"${attributes({ ...props, 'aria-invalid': invalid && 'true' })} bind:value />`,
	keyboard: [['Tab', 'Moves into the field and out of it. Everything else is up to the browser.']],
	accessibility: [
		'It is a native input. Give it a label with a matching for and id; a placeholder is no replacement.',
		'aria-invalid also draws the red border, so what is seen and what is announced cannot differ.',
		'On narrow screens the text is 16 pixels high, which keeps iOS from zooming in.'
	]
});

export const label = defineEntry({
	id: 'label',
	group: 'interface',
	name: { en: 'Label', de: 'Beschriftung' },
	summary: {
		en: 'Names a form field, and moves the focus there when clicked.',
		de: 'Benennt ein Formularfeld und setzt beim Klick den Fokus hinein.'
	},
	sketch: ['M10 28h76v16H10z', 'M10 18h32'],
	controls: {
		text: text('Project name', 'Content of the label'),
		disabled: toggle(false, 'Disables the field, which dims the label with it')
	},
	examples: [
		{ name: 'With a field', values: {} },
		{ name: 'Disabled field', values: { disabled: true } }
	],
	usage: ({ text, disabled }) =>
		disabled
			? `<div class="group grid gap-2" data-disabled="true">\n\t<Label for="name">${escape(text)}</Label>\n\t<Input id="name" disabled />\n</div>`
			: `<Label for="name">${escape(text)}</Label>\n<Input id="name" />`,
	keyboard: [],
	accessibility: [
		'It is a native label. The for attribute has to match the id of the field.',
		'A double click on it does not select its text, so quick clicks do no harm.'
	]
});

export const table = defineEntry({
	id: 'table',
	group: 'interface',
	name: { en: 'Table', de: 'Tabelle' },
	summary: {
		en: 'The parts of a table, styled. For sorting and pages, take the data table.',
		de: 'Die Teile einer Tabelle, gestaltet. Zum Sortieren und Blättern nimm die Datentabelle.'
	},
	sketch: ['M10 8h76v40H10zM10 28h76M10 38h76M36 8v40M61 8v40', 'M10 18h76'],
	controls: {
		caption: text('Opening hours', 'Content of Table.Caption'),
		footer: toggle(false, 'Shows Table.Footer')
	},
	examples: [
		{ name: 'Simple', values: {} },
		{ name: 'With footer', values: { footer: true } }
	],
	usage: ({ caption, footer }) =>
		[
			'<Table.Root>',
			`\t<Table.Caption>${escape(caption)}</Table.Caption>`,
			'\t<Table.Header>\n\t\t<Table.Row>\n\t\t\t<Table.Head scope="col">Day</Table.Head>\n\t\t\t<Table.Head scope="col">Open</Table.Head>\n\t\t</Table.Row>\n\t</Table.Header>',
			'\t<Table.Body>\n\t\t<Table.Row>\n\t\t\t<Table.Cell>Monday</Table.Cell>\n\t\t\t<Table.Cell>9 to 17</Table.Cell>\n\t\t</Table.Row>\n\t</Table.Body>',
			footer &&
				'\t<Table.Footer>\n\t\t<Table.Row>\n\t\t\t<Table.Cell>Per week</Table.Cell>\n\t\t\t<Table.Cell>28 hours</Table.Cell>\n\t\t</Table.Row>\n\t</Table.Footer>',
			'</Table.Root>'
		]
			.filter(Boolean)
			.join('\n'),
	keyboard: [],
	accessibility: [
		'These are native table elements, so screen readers can move by row and column.',
		'Give every table a caption. If it should not be seen, add the class sr-only.',
		'Set scope="col" or scope="row" on Table.Head; the component does not guess.',
		'A wide table scrolls inside its own box. Chrome and Firefox let the keyboard focus that box; Safari does so only for something focusable inside.'
	]
});

export const textarea = defineEntry({
	id: 'textarea',
	group: 'interface',
	name: { en: 'Text area', de: 'Textbereich' },
	summary: {
		en: 'A field for several lines that grows with the text.',
		de: 'Ein Feld für mehrere Zeilen, das mit dem Text wächst.'
	},
	sketch: ['M14 8h68v40H14zM76 46l4-4M70 46l10-10', 'M22 18h40M22 26h26'],
	controls: {
		value: text('It grows while you type.'),
		placeholder: text('', 'An attribute of the native element'),
		disabled: toggle(false, 'An attribute of the native element'),
		invalid: toggle(false, 'Sets aria-invalid')
	},
	examples: [
		{ name: 'With text', values: {} },
		{ name: 'Invalid', values: { value: '', invalid: true } },
		{ name: 'Disabled', values: { disabled: true } }
	],
	usage: ({ placeholder, disabled, invalid }) =>
		`<Label for="note">Note</Label>\n<Textarea id="note"${attributes({ placeholder, disabled, 'aria-invalid': invalid && 'true' })} bind:value />`,
	keyboard: [
		['Enter', 'Starts a new line.'],
		['Tab', 'Leaves the field; it does not insert a tab.']
	],
	accessibility: [
		'It is a native textarea and needs a label with a matching for and id.',
		'Growing with the text relies on the CSS property field-sizing. Browsers without it show a field of fixed height that scrolls.'
	]
});
