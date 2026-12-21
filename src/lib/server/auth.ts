import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// The parent PIN: 4–6 digits, hashed with scrypt. Five wrong tries lock the page for 5 minutes.
// Sessions live in memory, one hour each, so a restart of the server logs everyone out.

export const MAX_TRIES = 5;
export const LOCK_MS = 5 * 60_000;
export const SESSION_MS = 60 * 60_000;
export const COOKIE = 'robi_parent';

export const validPin = (pin: string) => /^\d{4,6}$/.test(pin);

export function hashPin(pin: string) {
	const salt = randomBytes(16);
	return `${salt.toString('hex')}:${scryptSync(pin, salt, 32).toString('hex')}`;
}

export function checkPin(pin: string, hash: string) {
	const [salt, key] = hash.split(':');
	if (!salt || !key) return false;
	const given = scryptSync(pin, Buffer.from(salt, 'hex'), 32);
	const real = Buffer.from(key, 'hex');
	return real.length === given.length && timingSafeEqual(real, given);
}

export function createAuth(now: () => number = Date.now) {
	let fails = 0;
	let lockedUntil = 0;
	const sessions = new Map<string, number>();

	return {
		/** Seconds the page is still locked, or 0. */
		lockedFor: () => Math.max(0, Math.ceil((lockedUntil - now()) / 1000)),
		/** Checks a try. Returns a session token when the PIN is right, else null. */
		login(pin: string, hash: string): string | null {
			if (now() < lockedUntil) return null;
			if (validPin(pin) && checkPin(pin, hash)) {
				fails = 0;
				return this.open();
			}
			if (++fails >= MAX_TRIES) {
				fails = 0;
				lockedUntil = now() + LOCK_MS;
			}
			return null;
		},
		open(): string {
			const token = randomBytes(24).toString('hex');
			sessions.set(token, now() + SESSION_MS);
			return token;
		},
		valid(token: string | undefined): boolean {
			const until = token ? sessions.get(token) : undefined;
			if (until === undefined) return false;
			if (until < now()) return (sessions.delete(token!), false);
			return true;
		},
		close(token: string | undefined) {
			if (token) sessions.delete(token);
		}
	};
}

export const auth = createAuth();
