import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { AI_API_KEY, AI_BASE_URL, AI_MODEL } from '$app/env/private';

/** `null` until the endpoint and the model are configured. */
export const chatModel =
	AI_BASE_URL && AI_MODEL
		? createOpenAICompatible({ name: 'chat', baseURL: AI_BASE_URL, apiKey: AI_API_KEY })(AI_MODEL)
		: null;
