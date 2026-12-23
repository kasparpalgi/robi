// The arrow keys walk, WASD looks around, and Space jumps: which of them are held. None is while
// the child writes (`off`).

type Ways = Record<string, [number, number]>;
const WALK: Ways = {
	ArrowUp: [0, 1],
	ArrowDown: [0, -1],
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0]
};
const LOOK: Ways = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };

export interface Keys {
	/** Right (+x) and forward (+y), each -1, 0 or 1; the diagonal is kept to length 1 by `steer`. */
	read(): { x: number; y: number; jump: boolean };
	/** WASD: where to turn the camera, right (+x) and up (+y), each -1, 0 or 1. */
	look(): { x: number; y: number };
	dispose(): void;
}

export function createKeys(off: () => boolean, target: Window = window): Keys {
	const down = new Set<string>();
	const keydown = (e: KeyboardEvent) => {
		if (e.ctrlKey || e.metaKey || e.altKey || off()) return;
		if (e.code in WALK || e.code in LOOK || e.code === 'Space') {
			down.add(e.code);
			e.preventDefault();
		}
	};
	const keyup = (e: KeyboardEvent) => down.delete(e.code);
	const clear = () => down.clear();
	target.addEventListener('keydown', keydown);
	target.addEventListener('keyup', keyup);
	target.addEventListener('blur', clear);
	const held = (ways: Ways) => {
		if (off()) down.clear();
		let x = 0;
		let y = 0;
		for (const code of down) {
			x += ways[code]?.[0] ?? 0;
			y += ways[code]?.[1] ?? 0;
		}
		return { x, y };
	};
	return {
		read: () => ({ ...held(WALK), jump: !off() && down.has('Space') }),
		look: () => held(LOOK),
		dispose() {
			target.removeEventListener('keydown', keydown);
			target.removeEventListener('keyup', keyup);
			target.removeEventListener('blur', clear);
		}
	};
}
