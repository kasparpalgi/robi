// The keyboard. Alone, the arrow keys walk, WASD looks around and Space jumps. When two play at one computer (lib/pair.ts), the
// child keeps the arrow keys and Space, and the grown-up always has the left side: WASD, Q to jump and E for ✋. ✋ of the child is
// Enter then. No key is held while the child writes (`off`).

export interface Hold {
	x: number; // right
	y: number; // forward. Each -1..1; `steer` keeps the diagonal to length 1
	jump: boolean;
	hand: boolean; // ✋: what is done with the thing that is near (action.ts)
}
export const NOTHING: Hold = { x: 0, y: 0, jump: false, hand: false };

type Side = Record<'up' | 'down' | 'left' | 'right' | 'jump' | 'hand', string>;
const RIGHT: Side = {
	up: 'ArrowUp',
	down: 'ArrowDown',
	left: 'ArrowLeft',
	right: 'ArrowRight',
	jump: 'Space',
	hand: 'Enter'
};
const LEFT: Side = {
	up: 'KeyW',
	down: 'KeyS',
	left: 'KeyA',
	right: 'KeyD',
	jump: 'KeyQ',
	hand: 'KeyE'
};
const ONLY_TWO = new Set([RIGHT.hand, LEFT.jump, LEFT.hand]);
const OURS = new Set([...Object.values(RIGHT), ...Object.values(LEFT)]);

export interface Keys {
	/** The arrow keys. */
	right(): Hold;
	/** WASD: the camera of one who plays alone, or the second player. */
	left(): Hold;
	dispose(): void;
}

export function createKeys(
	off: () => boolean,
	two: () => boolean,
	target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window
): Keys {
	const down = new Set<string>();
	const keydown = (e: KeyboardEvent) => {
		if (e.ctrlKey || e.metaKey || e.altKey || off()) return;
		if (!OURS.has(e.code) || (ONLY_TWO.has(e.code) && !two())) return;
		down.add(e.code);
		e.preventDefault();
	};
	const keyup = (e: KeyboardEvent) => void down.delete(e.code);
	const clear = () => down.clear();
	target.addEventListener('keydown', keydown);
	target.addEventListener('keyup', keyup);
	target.addEventListener('blur', clear);
	const held = (side: Side): Hold => {
		if (off()) clear();
		const is = (key: keyof Side) => down.has(side[key]);
		return {
			x: Number(is('right')) - Number(is('left')),
			y: Number(is('up')) - Number(is('down')),
			jump: is('jump'),
			hand: is('hand')
		};
	};
	return {
		right: () => held(RIGHT),
		left: () => held(LEFT),
		dispose() {
			target.removeEventListener('keydown', keydown);
			target.removeEventListener('keyup', keyup);
			target.removeEventListener('blur', clear);
		}
	};
}
