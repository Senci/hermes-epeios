const ORIGIN = 'http://self.invalid';

/** Returns `value` if it is a path on this site. Browsers read `//host` and `/\host` as another site. */
export function safeNext(value: string | null): string | null {
	if (!value?.startsWith('/')) return null;
	const url = URL.parse(value, ORIGIN);
	if (url?.origin !== ORIGIN) return null;
	// Parsing resolves dot segments, which can bring a leading `//` back. Removing a prefix can too, as
	// in `/de//host`, so it is refused anywhere.
	return url.pathname.includes('//') ? null : url.pathname + url.search + url.hash;
}
