import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';

// A letter the child knew lands on the island as a block with the letter on it. It is the child's own:
// `on` lets it be moved and taken away (catalog/index.ts › isFixed).

export const letterBlock = (
	id: string,
	letter: string,
	at: Vec3,
	color: number
): ObjectInstance => ({
	id,
	defId: 'letter',
	at,
	rot: 0,
	size: 'M',
	colors: [color],
	state: { on: true, letter: letter.charCodeAt(0) }
});

/** The letter on an object, if it is a letter block. */
export const letterOf = (obj: ObjectInstance | undefined): string | null =>
	obj?.defId === 'letter' && obj.state?.letter
		? String.fromCharCode(Number(obj.state.letter))
		: null;
