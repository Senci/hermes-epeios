import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { m } from '#lib/paraglide/messages.js';
import Chat from './chat.svelte';

const chunks = (...parts: object[]) =>
	parts.map((part) => `data: ${JSON.stringify(part)}\n\n`).join('');
const answer = (text: string) =>
	new Response(
		chunks(
			{ type: 'start' },
			{ type: 'text-start', id: '1' },
			{ type: 'text-delta', id: '1', delta: text },
			{ type: 'text-end', id: '1' },
			{ type: 'finish' }
		),
		{ headers: { 'content-type': 'text/event-stream' } }
	);

/** Replaces the endpoint. Each call to `fetch` takes the next response. */
function respond(...responses: (Response | Promise<Response>)[]) {
	const mock = vi.spyOn(globalThis, 'fetch');
	for (const response of responses) mock.mockImplementationOnce(() => Promise.resolve(response));
	return mock;
}

afterEach(() => vi.restoreAllMocks());

it('sends with Enter, keeps Shift+Enter for new lines and shows markup as text', async () => {
	const endpoint = respond(answer('<b>Hello</b>'));
	const screen = await render(Chat);
	const input = screen.getByLabelText(m.chat_input());

	await input.fill('One');
	await userEvent.keyboard('{Shift>}{Enter}{/Shift}Two');
	await expect.element(input).toHaveValue('One\nTwo');
	expect(endpoint).not.toHaveBeenCalled();

	await userEvent.keyboard('{Enter}');
	await expect.element(input).toHaveValue('');
	const log = screen.getByRole('log', { name: m.chat_log() });
	await expect.element(log.getByText('<b>Hello</b>', { exact: true })).toBeVisible();
	expect(endpoint).toHaveBeenCalledOnce();
});

it('does not send while an input method is composing', async () => {
	const endpoint = respond();
	const screen = await render(Chat);
	const input = screen.getByLabelText(m.chat_input());
	await input.fill('にほん');
	input
		.element()
		.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })
		);
	await expect.element(input).toHaveValue('にほん');
	expect(endpoint).not.toHaveBeenCalled();
});

it('offers to try again after an error', async () => {
	respond(new Response(null, { status: 500 }), answer('Better now'));
	const screen = await render(Chat);
	await screen.getByLabelText(m.chat_input()).fill('Hi');
	await screen.getByRole('button', { name: m.chat_send() }).click();

	await expect.element(screen.getByRole('alert').getByText(m.chat_error())).toBeVisible();
	await screen.getByRole('button', { name: m.chat_retry() }).click();
	await expect.element(screen.getByRole('log').getByText('Better now')).toBeVisible();
	await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
});

it('explains a refusal instead of offering a retry', async () => {
	respond(new Response(null, { status: 403 }));
	const screen = await render(Chat);
	await screen.getByLabelText(m.chat_input()).fill('Hi');
	await screen.getByRole('button', { name: m.chat_send() }).click();
	await expect.element(screen.getByRole('alert')).toHaveTextContent(m.chat_error_denied());
	expect(screen.getByRole('button', { name: m.chat_retry() }).query()).toBeNull();
});

it('can be stopped while it waits, and returns the focus to the message', async () => {
	const endpoint = respond(new Promise<Response>(() => {}));
	const screen = await render(Chat);
	await screen.getByLabelText(m.chat_input()).fill('Hi');
	await screen.getByRole('button', { name: m.chat_send() }).click();
	await screen.getByRole('button', { name: m.chat_stop() }).click();

	expect(endpoint.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
	await expect.element(screen.getByLabelText(m.chat_input())).toHaveFocus();
});
