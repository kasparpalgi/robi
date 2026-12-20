import type { Command } from '#lib/sim/commands.ts';

/**
 * The steer command for the held keys and stick: "forward" is where the camera looks, so the
 * avatar walks on the screen's up when the stick is up. Both inputs together are added, then kept to length 1.
 */
export function steerCommand(
	keys: { x: number; y: number; jump: boolean },
	stick: { x: number; y: number; jump: boolean },
	forward: readonly [number, number]
): Extract<Command, { t: 'steer' }> {
	let x = keys.x + stick.x;
	let y = keys.y + stick.y;
	const length = Math.hypot(x, y);
	if (length > 1) [x, y] = [x / length, y / length];
	const [fx, fz] = forward;
	// right is forward turned a quarter clockwise seen from above: (-fz, fx)
	return { t: 'steer', x: fx * y - fz * x, z: fz * y + fx * x, jump: keys.jump || stick.jump };
}
