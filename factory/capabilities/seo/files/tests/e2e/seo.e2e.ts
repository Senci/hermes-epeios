import { expect, test } from '@playwright/test';

test('robots.txt points to a sitemap whose pages all exist', async ({ request }) => {
	const robots = await (await request.get('/robots.txt')).text();
	expect(robots).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);

	const response = await request.get('/sitemap.xml');
	expect(response.headers()['content-type']).toContain('xml');
	const xml = await response.text();
	expect(xml).toContain('<urlset');
	for (const [, location = ''] of xml.matchAll(/<loc>(.+?)<\/loc>/g)) {
		const { pathname } = new URL(location);
		// Listed addresses must be final: search engines ignore those that redirect.
		const page = await request.get(pathname, { maxRedirects: 0 });
		expect(page.status(), pathname).toBe(200);
	}
});
