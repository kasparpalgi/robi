import type { RaceKind } from '#lib/shared/save.ts';
import { boat } from './boat.ts';
import { carrots } from './carrots.ts';
import { chest } from './chest.ts';
import { rally } from './rally.ts';
import { tower } from './tower.ts';
import type { RaceGame } from './types.ts';

/** Every race, in the order of the 🏆 card. */
export const GAMES: Record<RaceKind, RaceGame> = { tower, carrots, chest, boat, rally };
export const KINDS = Object.keys(GAMES) as RaceKind[];
