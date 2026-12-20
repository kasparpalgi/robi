// The page exposes `robi` (the world, the renderer and `apply`) when the address has `?test`.
interface Robi {
	apply(cmd: object): { ok: boolean };
	world: {
		blocks: Uint8Array;
		undo: unknown[];
		player: { pos: number[]; target: number[] | null };
	};
	renderer: {
		pick(x: number, y: number): number[] | null;
		camera: { forward(): [number, number] };
	};
}
interface Window {
	robi: Robi;
}
