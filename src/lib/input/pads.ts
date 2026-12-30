import type { Hold } from './keys.ts';

// Game controllers: an Xbox one, or any that the browser knows the buttons of ("standard"). The first is the child's, the second the
// other player's. The left stick or the cross walks, A jumps, X or B is ✋, and the right stick turns the camera.
// A browser shows a controller only after a button on it has been pressed.

const DEAD = 0.2; // a stick at rest is seldom quite in the middle
const [A, B, X] = [0, 1, 2];
const [UP, DOWN, LEFT, RIGHT] = [12, 13, 14, 15];

export interface Pad extends Hold {
	look: { x: number; y: number };
}
type Controller = Pick<Gamepad, 'connected' | 'mapping' | 'axes'> & {
	buttons: readonly Pick<GamepadButton, 'pressed'>[];
};

/** Right and up, from nothing at the edge of the middle to 1. */
function stick([x = 0, y = 0]: readonly number[]) {
	const far = Math.hypot(x, y);
	if (far < DEAD) return { x: 0, y: 0 };
	const k = Math.min(1, (far - DEAD) / (1 - DEAD)) / far;
	return { x: x * k, y: -y * k };
}

export function readPads(
	pads: readonly (Controller | null)[] = navigator.getGamepads?.() ?? []
): Pad[] {
	return pads
		.filter((p) => p !== null)
		.filter((p) => p.connected && p.mapping === 'standard')
		.map(({ axes, buttons }) => {
			const on = (i: number) => Number(buttons[i]?.pressed ?? false);
			const walk = stick(axes.slice(0, 2));
			return {
				x: walk.x + on(RIGHT) - on(LEFT),
				y: walk.y + on(UP) - on(DOWN),
				jump: on(A) > 0,
				hand: on(X) + on(B) > 0,
				look: stick(axes.slice(2, 4))
			};
		});
}
