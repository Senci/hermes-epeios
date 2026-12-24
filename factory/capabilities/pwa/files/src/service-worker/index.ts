import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { asset, resolve } from '$app/paths';
import { self } from '$app/service-worker';

/** Where the app starts: `/`, or `/some/path/` with a base path. */
const ROOT = resolve('/offline').replace(/offline$/, '');
// Caches belong to the whole origin, where other apps can live below other paths. No path contains a space.
const PREFIX = `app ${ROOT} `;
const CACHE = PREFIX + version;

const files = [
	...immutable.map(({ path }) => resolve(path as '/offline')),
	...assets.map(({ path }) => asset(path))
];
const pages = prerendered.map(({ path }) => resolve(path));
const saved = new Set([...files, ...pages]);

const storable = (response: Response) =>
	response.ok &&
	response.type === 'basic' &&
	!response.redirected &&
	!/no-store|private/i.test(response.headers.get('cache-control') ?? '');

async function install() {
	const cache = await caches.open(CACHE);
	// The app does not start without its files, so one failure keeps the previous version in place.
	await cache.addAll(files.map((file) => new Request(file, { cache: 'no-cache' })));
	await Promise.allSettled(
		pages.map(async (page) => {
			const response = await fetch(page, { cache: 'no-cache' });
			if (storable(response)) await cache.put(page, response);
		})
	);
}

async function activate() {
	const outdated = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== CACHE);
	await Promise.all(outdated.map((key) => caches.delete(key)));
	await self.clients.claim();
}

async function offlinePage(cache: Cache, pathname: string): Promise<Response> {
	const [locale] = pathname.slice(ROOT.length).split('/');
	const candidates = [`${ROOT}${locale}/offline`, resolve('/offline')];
	for (const path of candidates) {
		const response = await cache.match(path);
		if (!response) continue;
		// The page keeps the address that failed, so that reloading tries it again. Its relative
		// links to styles need the address it was built for.
		const html = (await response.text()).replace('<head>', `<head><base href="${path}" />`);
		return new Response(html, { status: 503, headers: { 'content-type': 'text/html' } });
	}
	return Response.error();
}

/** Network first: what readers see is only as old as their last connection. */
async function navigate(request: Request, { pathname, search }: URL): Promise<Response> {
	try {
		return await fetch(request);
	} catch {
		const cache = await caches.open(CACHE);
		const page = await cache.match(pathname);
		if (page) return page;
		// Servers redirect "/de/" to "/de" or the other way round.
		const twin = pathname.endsWith('/') ? pathname.slice(0, -1) : `${pathname}/`;
		if (saved.has(twin)) return Response.redirect(twin + search);
		return offlinePage(cache, pathname);
	}
}

async function fromCache(request: Request, pathname: string): Promise<Response> {
	const cache = await caches.open(CACHE);
	return (await cache.match(pathname)) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));

self.addEventListener('message', (event) => {
	if (event.data === 'skip-waiting') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== location.origin) return;

	// Everything else goes to the network untouched. In particular no response is ever added to the
	// cache here: API data and pages rendered per request can belong to one user.
	if (request.mode === 'navigate') event.respondWith(navigate(request, url));
	else if (saved.has(url.pathname) && !request.headers.has('range')) {
		event.respondWith(fromCache(request, url.pathname));
	}
});
