import type { Player, World } from './world.ts';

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
	avatar: { look: 0, color: 0 }
});

/** A player who is on the island: `apply` has checked it. */
export const playerOf = (world: World, id: string): Player => world.players.get(id)!;

/** The player closest to a place, along the ground. */
export function nearestPlayer(world: World, [x, , z]: readonly number[]): Player {
	const far = ({ pos }: Player) => Math.hypot(pos[0] - x, pos[2] - z);
	return [...world.players.values()].reduce((a, b) => (far(b) < far(a) ? b : a));
}

/** Is it so for somebody's feet? */
export const anyone = (world: World, test: (pos: Player['pos']) => boolean) =>
	[...world.players.values()].some((p) => test(p.pos));
