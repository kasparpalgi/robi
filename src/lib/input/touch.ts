// The on-screen joystick and jump button (ui/Joystick.svelte) write here; the game loop reads it.
// Plain values, not $state: they change every frame and Svelte need not hear about them.

export const touch = { x: 0, y: 0, jump: false }; // x right and y forward, each -1..1 (the stick's length is kept to 1)

/** Shown only on touch devices; `?touch` shows it anywhere, for trying it with a mouse. */
export function isTouchDevice(): boolean {
	return (
		new URLSearchParams(location.search).has('touch') ||
		navigator.maxTouchPoints > 0 ||
		matchMedia('(pointer: coarse)').matches
	);
}
