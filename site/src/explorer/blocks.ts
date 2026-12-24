import { attributes, defineEntry, escape, number, select, text, toggle } from './controls.js';

export const areaChart = defineEntry({
	id: 'area-chart',
	group: 'blocks',
	name: { en: 'Area chart', de: 'Flächendiagramm' },
	summary: {
		en: 'Values over time, drawn for the eye and written out as a table.',
		de: 'Werte im Zeitverlauf, fürs Auge gezeichnet und zugleich als Tabelle ausgeschrieben.'
	},
	sketch: ['M10 6v42h76M10 40l18-12 16 6 20-18 22 6', 'M10 44l18-6 16 3 20-9 22 4'],
	controls: {
		caption: text('Books sold'),
		xLabel: text('Day'),
		days: number(14, { min: 3, max: 60 }, 'Rows in data'),
		second: toggle(true, 'A second entry in series')
	},
	examples: [
		{ name: 'Two series', values: {} },
		{ name: 'One series', values: { second: false } },
		{ name: 'Long period', values: { days: 60 } }
	],
	usage: ({ caption, xLabel, second }) =>
		[
			'<AreaChart',
			'\tdata={sales}',
			'\tx={(row) => row.day}',
			`\txLabel="${escape(xLabel)}"`,
			'\tseries={[',
			`\t\t{ label: 'Shop', value: (row) => row.shop }${second ? ',' : ''}`,
			second && "\t\t{ label: 'Online', value: (row) => row.online }",
			'\t]}',
			`\tcaption="${escape(caption)}"`,
			'\tformatX={(day) => day.toLocaleDateString()}',
			'\tformatY={(value) => value.toLocaleString()}',
			'/>'
		]
			.filter(Boolean)
			.join('\n'),
	keyboard: [],
	accessibility: [
		'It is a figure named by its caption. The drawing is hidden from screen readers; they get a table with the same values.',
		'Without JavaScript the table is shown instead of the drawing.',
		'The values at the pointer appear only for the mouse. The table is the equivalent for everyone else.',
		'The two default colours differ by at least 3:1 from the background and from each other.'
	]
});

export const chat = defineEntry({
	id: 'chat',
	group: 'blocks',
	name: { en: 'Chat', de: 'Chat' },
	summary: {
		en: 'A conversation with a language model, with answers that arrive bit by bit.',
		de: 'Eine Unterhaltung mit einem Sprachmodell, deren Antworten nach und nach eintreffen.'
	},
	sketch: ['M44 6h42v14H44zM10 26h46v12H10zM10 44h76v8H10z', 'M16 32h30'],
	controls: {
		answer: select(
			['stream', 'failure', 'denied', 'too long', 'not set up'],
			'stream',
			'What the stand-in replies'
		)
	},
	examples: [
		{ name: 'Answer', values: {} },
		{ name: 'Failure with retry', values: { answer: 'failure' } },
		{ name: 'No access', values: { answer: 'denied' } }
	],
	usage: () => '<Chat />',
	standIn:
		'There is no language model behind this page. A function in the preview takes the place of the endpoint /api/chat and streams a fixed text. Nothing you type leaves your browser.',
	height: 440,
	keyboard: [
		['Enter', 'Sends the message. While an input method is composing, it accepts the suggestion.'],
		['Shift + Enter', 'Starts a new line.']
	],
	accessibility: [
		'The conversation is a log: new messages are announced politely, and it is marked as busy while an answer arrives.',
		'After Stop, Try again and New conversation the pressed button is gone, so the focus moves to the message field.',
		'The page follows the answer only while the reader is at the end.',
		'Answers are shown as text. Markup in them is not run.'
	]
});

export const colorField = defineEntry({
	id: 'color-field',
	group: 'blocks',
	name: { en: 'Colour field', de: 'Farbfeld' },
	summary: {
		en: 'Picks a colour, or takes its hex code from the keyboard.',
		de: 'Wählt eine Farbe aus oder nimmt ihren Hex-Code über die Tastatur an.'
	},
	sketch: ['M36 18h50v20H36zM44 28h26', 'M10 18h20v20H10z'],
	controls: { label: text('Text colour'), value: text('#5b21b6') },
	examples: [
		{ name: 'Valid', values: {} },
		{ name: 'Not a colour', values: { value: 'purple-ish' } }
	],
	usage: ({ label }) =>
		`<ColorField label="${escape(label)}" bind:value={color} oninput={update} />`,
	keyboard: [
		['Tab', 'Moves from the colour picker to the text field.'],
		['Enter, Space', 'Opens the picker of the browser.']
	],
	accessibility: [
		'Picker and text field form a fieldset named by the label. Each also has a name of its own.',
		'Not every browser has a picker that works with the keyboard, so the text field is a full alternative.',
		'An invalid code sets aria-invalid, and the message below describes the field.'
	]
});

export const dataTable = defineEntry({
	id: 'data-table',
	group: 'blocks',
	name: { en: 'Data table', de: 'Datentabelle' },
	summary: {
		en: 'A table that can be searched, sorted and paged.',
		de: 'Eine Tabelle zum Durchsuchen, Sortieren und Blättern.'
	},
	sketch: ['M10 20h76v24H10zM10 28h76M10 36h76M48 20v24M66 50h8M78 50h8', 'M10 6h30v8H10z'],
	controls: {
		caption: text('Moons of the solar system'),
		pageSize: number(5, { min: 1, max: 20 }, undefined),
		empty: toggle(false, 'Passes an empty array as data')
	},
	examples: [
		{ name: 'Five per page', values: {} },
		{ name: 'All on one page', values: { pageSize: 20 } },
		{ name: 'Without data', values: { empty: true } }
	],
	usage: ({ caption, pageSize }) =>
		`<script lang="ts">\n\tconst columns: DataTableColumn<Moon>[] = [\n\t\t{ accessorKey: 'name', header: 'Name' },\n\t\t{ accessorKey: 'planet', header: 'Planet' },\n\t\t{ accessorKey: 'radius', header: 'Radius (km)', meta: { align: 'end' } }\n\t];\n</script>\n\n<DataTable data={moons} {columns}${attributes({ caption, pageSize }, { pageSize: 10 })} />`,
	keyboard: [
		['Tab', 'Moves through the search field, the column headers and the page buttons.'],
		['Enter, Space', 'On a column header: sorts by it, then the other way round, then not at all.']
	],
	accessibility: [
		'The sorted column carries aria-sort, and its arrow is hidden from screen readers.',
		'Page and number of rows are a status message, so searching and paging are announced.',
		'The page buttons are a navigation named after the table, which keeps several tables apart.'
	]
});

export const docsSearch = defineEntry({
	id: 'docs-search',
	group: 'blocks',
	name: { en: 'Documentation search', de: 'Suche in der Dokumentation' },
	summary: {
		en: 'Finds sections in the documentation, without a search server.',
		de: 'Findet Abschnitte in der Dokumentation, ohne einen Suchserver.'
	},
	sketch: ['M10 8h76v14H10zM10 32h60M10 40h44M10 48h52', 'M20 14a3 3 0 1 0 .1 0M22 17l3 3'],
	controls: {},
	examples: [{ name: 'Default', values: {} }],
	usage: () => '<DocsSearch />',
	height: 440,
	keyboard: [
		['Tab', 'Moves from the field to the results, which are ordinary links.'],
		['Enter', 'On a result: opens the section.']
	],
	accessibility: [
		'It is a search landmark, so screen readers can jump to it.',
		'The number of results is a status message and is announced while you type.',
		'The index is loaded when the field takes the focus. If that fails, the message says so.',
		'This one is not a stand-in: it searches the documentation of this site.'
	]
});

export const flowCanvas = defineEntry({
	id: 'flow-canvas',
	group: 'blocks',
	name: { en: 'Flow canvas', de: 'Flussdiagramm' },
	summary: {
		en: 'A diagram of nodes and connections that can be rearranged.',
		de: 'Ein Diagramm aus Knoten und Verbindungen, das sich umbauen lässt.'
	},
	sketch: [
		'M8 8h26v12H8zM62 22h26v12H62zM8 38h26v12H8z',
		'M34 14c16 0 12 12 28 12M34 44c16 0 12-14 28-14'
	],
	controls: {
		label: text('How a request becomes an app'),
		nodesDraggable: toggle(true, 'A prop of Svelte Flow')
	},
	examples: [
		{ name: 'Editable', values: {} },
		{ name: 'Fixed positions', values: { nodesDraggable: false } }
	],
	usage: ({ label, nodesDraggable }) =>
		`<script lang="ts">\n\tlet nodes = $state.raw<Node[]>([\n\t\t{ id: 'idea', position: { x: 0, y: 0 }, data: { label: 'Idea' } },\n\t\t{ id: 'app', position: { x: 0, y: 100 }, data: { label: 'App' } }\n\t]);\n\tlet edges = $state.raw<Edge[]>([{ id: 'build', source: 'idea', target: 'app' }]);\n</script>\n\n<FlowCanvas bind:nodes bind:edges label="${escape(label)}"${nodesDraggable ? '' : ' nodesDraggable={false}'} />`,
	height: 420,
	keyboard: [
		['Tab', 'Moves through nodes, connections and the control buttons.'],
		['Enter, Space', 'Selects the focused node or connection.'],
		['Arrow keys', 'Move the selected node.'],
		['Delete, Backspace', 'Remove what is selected.'],
		['Escape', 'Clears the selection.']
	],
	accessibility: [
		'The canvas is an application named by its label, with instructions for the keyboard in the language of the page.',
		'Moved nodes are announced with their new position.',
		'New connections can only be drawn with a pointer. Offer a form as well if your users have to create them.'
	]
});

export const formField = defineEntry({
	id: 'form-field',
	group: 'blocks',
	name: { en: 'Form field', de: 'Formularfeld' },
	summary: {
		en: 'Label, input, hint and error message, connected to each other.',
		de: 'Beschriftung, Eingabe, Hinweis und Fehlermeldung, miteinander verbunden.'
	},
	sketch: ['M10 18h76v18H10zM10 10h26', 'M10 44h44'],
	controls: {
		label: text('Email'),
		type: select(['text', 'email', 'password'], 'email'),
		hint: text('We only use it to sign you in.'),
		errors: text('', 'The first message in errors; empty for none')
	},
	examples: [
		{ name: 'With hint', values: {} },
		{ name: 'With error', values: { errors: 'Enter a valid email address.' } },
		{
			name: 'New password',
			values: { label: 'New password', type: 'password', hint: 'At least 8 characters' }
		}
	],
	usage: ({ errors, ...props }) =>
		`<FormField name="field"${attributes(props, { type: 'text' })}${errors ? ` errors={[${JSON.stringify(errors)}]}` : ''} />`,
	standIn:
		'In a project the errors come from a form action on the server. Here the button runs a check in the preview that refuses values without an @ or, for passwords, shorter than 8 characters. Nothing is sent.',
	keyboard: [
		['Tab', 'Moves into the field and out of it.'],
		['Enter', 'Submits the form around it.']
	],
	accessibility: [
		'The label is connected to the input. Hint or error describe it and are read out with it.',
		'An error takes the place of the hint and sets aria-invalid.',
		'The generated sign-in pages move the focus to the first invalid field after submitting. This example does the same.'
	]
});

export const seo = defineEntry({
	id: 'seo',
	group: 'blocks',
	name: { en: 'SEO tags', de: 'SEO-Angaben' },
	summary: {
		en: 'Title, description, translations and preview for search engines and social networks.',
		de: 'Titel, Beschreibung, Übersetzungen und Vorschau für Suchmaschinen und soziale Netze.'
	},
	sketch: ['M22 14L10 28l12 14M74 14l12 14-12 14', 'M56 10L40 46'],
	controls: {
		title: text('Opening hours'),
		description: text('When we are open, and how to reach us outside these times.'),
		type: select(['website', 'article'], 'website'),
		image: text('')
	},
	examples: [
		{ name: 'Page', values: {} },
		{ name: 'Article', values: { type: 'article', title: 'How we roast' } },
		{ name: 'With image', values: { image: '/preview.jpg' } },
		{ name: 'Start page', values: { title: '' } }
	],
	usage: (props) => `<Seo${attributes(props, { type: 'website' })} />`,
	standIn:
		'The component shows nothing on the page. The preview lists what it has written into the head of its own document.',
	keyboard: [],
	accessibility: [
		'The title is the first thing a screen reader says about a page, and what tells tabs apart. Give every page its own.',
		'The name of the site is added by the component, and comes last.'
	]
});

export const updatePrompt = defineEntry({
	id: 'update-prompt',
	group: 'blocks',
	name: { en: 'Update prompt', de: 'Update-Hinweis' },
	summary: {
		en: 'Tells people that a new version of an installed app is ready.',
		de: 'Sagt Bescheid, dass eine neue Version der installierten App bereitliegt.'
	},
	sketch: ['M20 6h56v44H20zM20 36h56M28 43h20', 'M62 40h8v6h-8z'],
	controls: { waiting: toggle(true, 'Whether a new version has been downloaded') },
	examples: [
		{ name: 'New version', values: {} },
		{ name: 'Up to date', values: { waiting: false } }
	],
	usage: () => '<!-- Once, at the end of the root layout -->\n<UpdatePrompt />',
	standIn:
		'This site has no service worker. The preview pretends to have one with a new version waiting. Reload does what it does in an app: it reloads, here only the preview.',
	keyboard: [['Enter, Space', 'On the button: switches to the new version and reloads the page.']],
	accessibility: [
		'The status region is always on the page and only its content appears later. That is what makes screen readers announce it.',
		'The focus stays where it is, and nothing reloads until the button is pressed.'
	]
});
