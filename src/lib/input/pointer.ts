// Mouse and touch on the canvas: a press is a tap, and a drag turns the camera. A mouse drags only when
// `drags` says so; otherwise every press is a tap where it began, however much the hand slips.
// Only the first finger counts, so a second one cannot upset a drag.

const DRAG = 8; // pixels a press may move and still be a tap

export interface PointerHandlers {
	tap(clientX: number, clientY: number): void;
	drag(dx: number, dy: number): void;
	/** May this pointer turn the camera now? */
	drags(mouse: boolean): boolean;
	/** A mouse moving over the canvas with nothing pressed. */
	hover?(clientX: number, clientY: number): void;
}

export function createPointer(canvas: HTMLElement, on: PointerHandlers): () => void {
	let id = -1;
	let start = [0, 0];
	let last = [0, 0];
	let dragging = false;

	const down = (e: PointerEvent) => {
		if (id !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
		id = e.pointerId;
		start = last = [e.clientX, e.clientY];
		dragging = false;
		canvas.setPointerCapture(id);
	};
	const move = (e: PointerEvent) => {
		if (id === -1 && e.pointerType === 'mouse') on.hover?.(e.clientX, e.clientY);
		if (e.pointerId !== id || !on.drags(e.pointerType === 'mouse')) return;
		if (!dragging && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < DRAG) return;
		dragging = true;
		on.drag(e.clientX - last[0], e.clientY - last[1]);
		last = [e.clientX, e.clientY];
	};
	const up = (e: PointerEvent) => {
		if (e.pointerId !== id) return;
		id = -1;
		if (e.type === 'pointerup' && !dragging) on.tap(start[0], start[1]);
	};
	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', up);
	return () => {
		canvas.removeEventListener('pointerdown', down);
		canvas.removeEventListener('pointermove', move);
		canvas.removeEventListener('pointerup', up);
		canvas.removeEventListener('pointercancel', up);
	};
}
