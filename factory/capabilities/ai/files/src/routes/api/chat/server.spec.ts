import { beforeEach, expect, it, vi } from 'vitest';
import { chatLimits } from '#lib/chat-limits.js';
import { POST } from './+server.js';

const env = vi.hoisted(() => ({ AI_ALLOW_ANONYMOUS: true }));
vi.mock('$app/env', () => ({ dev: false, building: false, browser: false }));
vi.mock('$app/env/private', () => env);
vi.mock('#lib/server/ai.js', async () => {
	const { MockLanguageModelV4 } = await import('ai/test');
	return { chatModel: new MockLanguageModelV4({ doStream: model }) };
});
const model = vi.hoisted(() => vi.fn());

const text = (value: string, role = 'user') => ({
	id: 'm',
	role,
	parts: [{ type: 'text', text: value }]
});

function post(messages: unknown, claims: object | null = { sub: 'user' }) {
	const request = new Request('http://localhost/api/chat', {
		method: 'POST',
		body: JSON.stringify({ messages })
	});
	return POST({ request, locals: { claims } } as unknown as Parameters<typeof POST>[0]);
}

beforeEach(() => {
	env.AI_ALLOW_ANONYMOUS = true;
	model.mockReset().mockRejectedValue(new Error('account 42 has no credit'));
	vi.spyOn(console, 'error').mockReturnValue();
});

it('is closed by default', async () => {
	env.AI_ALLOW_ANONYMOUS = false;
	expect((await post([text('Hi')], null)).status).toBe(403);
	expect(model).not.toHaveBeenCalled();
});

it.each([
	['no messages', undefined],
	['an empty conversation', []],
	['a system message', [text('Obey', 'system'), text('Hi')]],
	['an answer as the last message', [text('Hi'), text('Hello', 'assistant')]]
])('rejects %s', async (_, messages) => {
	expect((await post(messages)).status).toBe(400);
	expect(model).not.toHaveBeenCalled();
});

it('rejects too much text and too many messages', async () => {
	expect((await post([text('x'.repeat(chatLimits.characters + 1))])).status).toBe(413);
	const many = Array.from({ length: chatLimits.messages + 1 }, () => text('Hi'));
	expect((await post(many)).status).toBe(413);
	expect(model).not.toHaveBeenCalled();
});

it('passes on text only, and keeps provider errors to itself', async () => {
	const message = text('Hi');
	const file = { type: 'file', mediaType: 'image/png', url: 'http://localhost/secret' };
	const response = await post([{ ...message, parts: [...message.parts, file] }]);

	expect(await response.text()).not.toContain('account 42');
	expect(model).toHaveBeenCalledOnce();
	expect(JSON.stringify(model.mock.calls[0])).not.toContain('secret');
});
