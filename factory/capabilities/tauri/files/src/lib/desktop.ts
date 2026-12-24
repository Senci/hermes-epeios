import { invoke, isTauri } from '@tauri-apps/api/core';
import { z } from 'zod';

// The only place that talks to Rust. In a plain browser the note lives in localStorage, so
// `bun run dev` and the browser tests work without the desktop shell.
const key = 'note';

export async function loadNote(): Promise<string> {
	if (!isTauri()) return localStorage.getItem(key) ?? '';
	return z.string().parse(await invoke('load_note'));
}

export async function saveNote(text: string): Promise<void> {
	if (isTauri()) await invoke('save_note', { text });
	else localStorage.setItem(key, text);
}
