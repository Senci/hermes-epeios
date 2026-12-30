// Just enough of Supabase Auth and the Data API for the browser tests, kept in memory.
// It filters rows by owner to look real, but proves nothing about access rules: row level security is
// proven by the pgTAP tests in supabase/tests. Tests run in parallel, so each one uses its own address.
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createServer } from 'node:http';

/** Signs in any address. Must match tests/e2e/login.ts. */
const PASSWORD = 'e2e-password';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const kid = randomUUID();
const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig' }] };

/** @type {Map<string, Record<string, unknown>[]>} */
const tables = new Map();

/** @param {unknown} value */
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** @param {string} email @param {string} method How the user proved who they are. */
function session(email, method) {
	const hash = createHash('sha256').update(email).digest('hex');
	const id = hash.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5');
	const now = Math.floor(Date.now() / 1000);
	const claims = {
		iss: 'stub',
		sub: id,
		aud: 'authenticated',
		role: 'authenticated',
		iat: now,
		exp: now + 3600,
		aal: 'aal1',
		session_id: randomUUID(),
		amr: [{ method, timestamp: now }],
		email
	};
	const content = `${encode({ alg: 'ES256', typ: 'JWT', kid })}.${encode(claims)}`;
	const key = { key: privateKey, dsaEncoding: /** @type {const} */ ('ieee-p1363') };
	return {
		access_token: `${content}.${sign('sha256', Buffer.from(content), key).toString('base64url')}`,
		token_type: 'bearer',
		expires_in: 3600,
		expires_at: now + 3600,
		refresh_token: email,
		user: { id, email, aud: 'authenticated', app_metadata: {}, user_metadata: {} }
	};
}

/** @param {string} code @returns {[number, object]} */
const refuse = (code) => [400, { code: 400, error_code: code, msg: code }];

/**
 * @param {string} route
 * @param {Record<string, string>} body
 * @param {{ sub: string, email: string } | null} user
 * @param {URLSearchParams} query
 * @returns {[number, unknown?]}
 */
function answer(route, body, user, query) {
	const { email = '', password, token_hash = '' } = body;
	switch (route) {
		case 'GET /auth/v1/.well-known/jwks.json':
			return [200, jwks];
		case 'POST /auth/v1/token':
			if (body.refresh_token === 'revoked') {
				return [400, { code: 'refresh_token_not_found', message: 'Invalid Refresh Token' }];
			}
			if (body.refresh_token) return [200, session(String(body.refresh_token), 'password')];
			return password === PASSWORD
				? [200, session(email, 'password')]
				: refuse('invalid_credentials');
		case 'POST /auth/v1/signup':
			return [200, { id: randomUUID(), email }];
		case 'POST /auth/v1/recover':
			return [200, {}];
		case 'POST /auth/v1/verify':
			// The tests use the address as the token.
			return token_hash.includes('@') ? [200, session(token_hash, 'otp')] : refuse('otp_expired');
		case 'POST /auth/v1/logout':
			return [204];
		case 'PUT /auth/v1/user':
			return body.current_password && body.current_password !== PASSWORD
				? refuse('current_password_invalid')
				: [200, { id: user?.sub, email: user?.email }];
	}

	const [method, table] = route.split(' /rest/v1/');
	if (!table || !user) return [404, { message: 'Not implemented in the stub' }];
	const rows = tables.get(table) ?? [];
	const own = rows.filter((row) => row.user_id === user.sub);
	if (method === 'GET') return [200, own.toReversed()];
	if (method === 'POST') {
		const created_at = new Date().toISOString();
		tables.set(table, [...rows, { id: randomUUID(), user_id: user.sub, created_at, ...body }]);
		return [201];
	}
	if (method === 'DELETE') {
		const id = query.get('id')?.replace('eq.', '');
		tables.set(
			table,
			rows.filter((row) => !own.includes(row) || row.id !== id)
		);
		return [204];
	}
	return [405];
}

createServer(async (request, response) => {
	const url = new URL(request.url ?? '/', 'http://localhost');
	let text = '';
	for await (const chunk of request) text += chunk;
	const token = request.headers.authorization?.split('.')[1];
	const user = token ? JSON.parse(Buffer.from(token, 'base64url').toString()) : null;

	const route = `${request.method} ${url.pathname}`;
	const [status, body] = answer(route, text ? JSON.parse(text) : {}, user, url.searchParams);
	response.writeHead(status, { 'content-type': 'application/json' });
	response.end(body === undefined ? undefined : JSON.stringify(body));
}).listen(Number(process.argv[2]), '127.0.0.1');
