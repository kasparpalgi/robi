import type { ObjectInstance } from '#lib/shared/save.ts';
import { farm } from './farm.ts';
import { fun } from './fun.ts';
import { house } from './house.ts';
import { island } from './island.ts';
import { nature } from './nature.ts';
import { playground } from './playground.ts';
import { vehicles } from './vehicles.ts';
import { OWN } from '../voyage/isle.ts';
import { CATEGORIES, type Category, type ObjectDef } from './types.ts';

// The object catalogue: the 31 things a child can place and the ones it cannot (island.ts), each drawn from primitive parts
// (doc/plan/01-product.md › Objects). Code, not save data: a save holds only an object's `defId`.

export type { Box6, Category, ObjectDef, Part, Shape, TapAction } from './types.ts';
export { CATEGORIES };

export const catalog: Record<string, ObjectDef> = Object.fromEntries(
	[...nature, ...farm, ...playground, ...vehicles, ...house, ...fun, ...island].map((d) => [
		d.id,
		d
	])
);

/** The def for a catalogue id, or undefined. Own keys only, so "constructor" is not an object. */
export const defOf = (id: string): ObjectDef | undefined =>
	Object.hasOwn(catalog, id) ? catalog[id] : undefined;

/** The objects of one picture category, in catalogue order. */
export const inCategory = (category: Category): ObjectDef[] =>
	Object.values(catalog).filter((d) => d.category === category && !d.hidden);

/** The child cannot move, change or remove it: the charging station, a chest that is still shut, or what belongs to the second island. */
export const isFixed = (obj: ObjectInstance): boolean =>
	OWN.has(obj.id) || (Boolean(defOf(obj.defId)?.hidden) && !obj.state?.on);
