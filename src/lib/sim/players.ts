import type { Player, World } from './world.ts';
import { hypot } from './hypot.ts';

// Who plays on the island. Most rules are about the player who gives the command (`by` in commands.ts), a robot
// that looks for the child goes to the nearest one, and a place is free only when nobody stands there.

export const newPlayer = (pos: Player['pos']): Player => ({
	pos,
	vy: 0,
	onGround: false,
	target: null,
	path: [],
	steer: { x: 0, z: 0, jump: false },
	ride: null,
	seat: null,
	away: false,
	avatar: { look: 0, color: 0 },
	hat: 0,
	wash: null,
	jam: 0
});

/** A player who is on the island: `apply` has checked it. */
export const playerOf = (world: World, id: string): Player => world.players.get(id)!;

/** The second one at the same computer as the player `id` (company.ts). */
export const mateOf = (id: string) => `${id}b`;

/** The player closest to a place, along the ground. One who is away counts only when everybody is. */
export function nearestPlayer(world: World, [x, , z]: readonly number[]): Player {
	const far = ({ pos }: Player) => hypot(pos[0] - x, pos[2] - z);
	const all = [...world.players.values()];
	const here = all.filter((p) => !p.away);
	return (here.length ? here : all).reduce((a, b) => (far(b) < far(a) ? b : a));
}

/** May the player `by` stop what `began` started for everybody? Only the one who did, or anybody once that one has gone. */
export const stillLeads = ({ players }: World, began: string, by: string) =>
	began === by || (players.get(began)?.away ?? true);

/** Is it so for somebody's feet? */
export const anyone = (world: World, test: (pos: Player['pos']) => boolean) =>
	[...world.players.values()].some((p) => test(p.pos));
