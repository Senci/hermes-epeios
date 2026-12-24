import {
	convertToModelMessages,
	createUIMessageStreamResponse,
	safeValidateUIMessages,
	streamText,
	toUIMessageStream
} from 'ai';
import { z } from 'zod';
import { chatLimits } from '#lib/chat-limits.js';
import { chatModel } from '#lib/server/ai.js';
import { mayChat } from '#lib/server/chat-access.js';
import type { RequestHandler } from './$types';

// Only text gets through. File parts could make the server download any URL, and a `system` role
// would let the browser rewrite the instructions.
const body = z.object({
	messages: z.array(
		z.object({
			id: z.string().max(100),
			role: z.enum(['user', 'assistant']),
			parts: z
				.array(z.looseObject({ type: z.string() }))
				.transform((parts) => parts.filter((part) => part.type === 'text'))
				.pipe(z.array(z.object({ type: z.literal('text'), text: z.string() })))
		})
	)
});

const refuse = (status: number) => new Response(null, { status });

export const POST: RequestHandler = async (event) => {
	if (!mayChat(event)) return refuse(403);
	if (!chatModel) return refuse(503);

	const input = body.safeParse(await event.request.json().catch(() => null));
	if (!input.success) return refuse(400);

	// An answer that was stopped before its first word is empty.
	const sent = input.data.messages.filter(({ parts }) => parts.length > 0);
	const characters = sent
		.flatMap(({ parts }) => parts)
		.reduce((sum, { text }) => sum + text.length, 0);
	if (sent.length > chatLimits.messages || characters > chatLimits.characters) return refuse(413);

	const messages = await safeValidateUIMessages({ messages: sent });
	if (!messages.success || messages.data.at(-1)?.role !== 'user') return refuse(400);

	const result = streamText({
		model: chatModel,
		messages: await convertToModelMessages(messages.data),
		maxOutputTokens: chatLimits.outputTokens,
		abortSignal: event.request.signal,
		onError: ({ error }) => console.error('chat:', error)
	});
	return createUIMessageStreamResponse({
		// Provider errors can contain the endpoint, the account or the prompt: they stay in the log.
		stream: toUIMessageStream({
			stream: result.stream,
			sendReasoning: false,
			onError: () => 'failed'
		})
	});
};
