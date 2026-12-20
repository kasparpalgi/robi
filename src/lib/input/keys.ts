// Arrow keys and WASD: which way is held, and whether Space is down.

const MAP: Record<string, [number, number]> = {
	ArrowUp: [0, 1],
	KeyW: [0, 1],
	ArrowDown: [0, -1],
	KeyS: [0, -1],
	ArrowLeft: [-1, 0],
	KeyA: [-1, 0],
	ArrowRight: [1, 0],
	KeyD: [1, 0]
};

export interface Keys {
	/** Right (+x) and forward (+y), each -1, 0 or 1; the diagonal is kept to length 1 by `steer`. */
	read(): { x: number; y: number; jump: boolean };
	dispose(): void;
}

export function createKeys(target: Window = window): Keys {
	const down = new Set<string>();
	const keydown = (e: KeyboardEvent) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.code in MAP || e.code === 'Space') {
			down.add(e.code);
			e.preventDefault();
		}
	};
	const keyup = (e: KeyboardEvent) => down.delete(e.code);
	const clear = () => down.clear();
	target.addEventListener('keydown', keydown);
	target.addEventListener('keyup', keyup);
	target.addEventListener('blur', clear);
	return {
		read() {
			let x = 0;
			let y = 0;
			for (const code of down) {
				x += MAP[code]?.[0] ?? 0;
				y += MAP[code]?.[1] ?? 0;
			}
			return { x: Math.sign(x), y: Math.sign(y), jump: down.has('Space') };
		},
		dispose() {
			target.removeEventListener('keydown', keydown);
			target.removeEventListener('keyup', keyup);
			target.removeEventListener('blur', clear);
		}
	};
}
