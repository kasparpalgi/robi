import { timingSafeEqual } from 'node:crypto';
import { env } from './env.ts';

// Who gets in when the game can be reached from outside the home (scripts/README.md). A device opens a secret link
// once, `/tere/<key>`, and keeps the key in a cookie. FAMILY_KEY opens everything (`/vanem` still asks its PIN), GUEST_KEY
// only a visit: to look at the island and to race. Without a FAMILY_KEY there is no gate: the game is on the home network.

export const GATE = 'robi_key';
export type Role = 'family' | 'guest';

const same = (a: string, b: string | undefined) => {
	const [x, y] = [Buffer.from(a), Buffer.from(b ?? '')];
	return y.length >= 16 && x.length === y.length && timingSafeEqual(x, y);
};

/** Who holds this key, or null. */
export function roleOf(key: string | undefined, keys: NodeJS.ProcessEnv = env): Role | null {
	if (!keys.FAMILY_KEY) return 'family';
	if (key && same(key, keys.FAMILY_KEY)) return 'family';
	return key && same(key, keys.GUEST_KEY) ? 'guest' : null;
}

const VISIT = new Set([
	'GET /',
	'GET /api/play',
	'GET /api/world',
	'GET /api/together',
	'POST /api/together'
]);

/** Everything else is closed, so a new address is closed to guests until it is added here. */
export const guestMay = (method: string, path: string) =>
	path.startsWith('/_app/') || VISIT.has(`${method === 'HEAD' ? 'GET' : method} ${path}`);

/** The links to hand out, for the parent to copy: to this game, or (without a gate) to the one that .env says is on the internet. */
export function linksOf(keys: NodeJS.ProcessEnv = env) {
	const { FAMILY_KEY, GUEST_KEY, FAMILY_LINK, GUEST_LINK } = keys;
	if (FAMILY_KEY)
		return { family: `/tere/${FAMILY_KEY}`, guest: GUEST_KEY && `/tere/${GUEST_KEY}` };
	return FAMILY_LINK ? { family: FAMILY_LINK, guest: GUEST_LINK } : null;
}
