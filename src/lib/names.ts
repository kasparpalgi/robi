import type { Child } from '#lib/shared/profile.ts';

// The names of the children, for the page to show: over their heads on the island (render/nameTag.ts). Two children never
// have the same face, so the face says who it is, and no name has to go into the world, the save or to a guest.

type Named = Pick<Child, 'look' | 'color' | 'name'>;
let names = new Map<string, string>();

export function knowNames(children: Named[]) {
	names = new Map(children.map(({ look, color, name }) => [`${look}.${color}`, name]));
}

/** In capitals, the letters that a child learns first. '' when it has none. */
export const nameOf = (look: number, color: number) =>
	(names.get(`${look}.${color}`) ?? '').toLocaleUpperCase('et');
