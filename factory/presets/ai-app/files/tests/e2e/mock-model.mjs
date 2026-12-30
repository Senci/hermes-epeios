// The part of the OpenAI API the chat uses. Answers with the question, and fails when asked to.
import { createServer } from 'node:http';
import { setTimeout } from 'node:timers/promises';

const failed = new Set();

createServer(async (request, response) => {
	if (request.method !== 'POST') return response.end('ok');
	let body = '';
	for await (const chunk of request) body += chunk;
	const { content } = JSON.parse(body).messages.at(-1);

	// Fails once per question, so that a retry succeeds.
	if (content.startsWith('fail') && !failed.has(content)) {
		failed.add(content);
		response.writeHead(400, { 'content-type': 'application/json' });
		return response.end(JSON.stringify({ error: { message: 'internal provider detail' } }));
	}

	/** @param {object} delta @param {string | null} finish_reason */
	const send = (delta, finish_reason = null) =>
		response.write(
			`data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] })}\n\n`
		);
	response.writeHead(200, { 'content-type': 'text/event-stream' });
	send({ role: 'assistant', content: 'You said: ' });
	const words = content.startsWith('endless') ? Array(1000).fill('more ') : [content];
	for (const word of words) {
		await setTimeout(100);
		if (response.destroyed) return;
		send({ content: word });
	}
	send({}, 'stop');
	response.end('data: [DONE]\n\n');
}).listen(Number(process.argv[2]), '127.0.0.1');
