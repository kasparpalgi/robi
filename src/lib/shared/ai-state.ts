import { z } from 'zod';
import { RobotId } from './save.ts';

// What the robots remember, `ai.json` (doc/plan/05-data-models.md › AI state). Made from game events
// only, never from the child's own words, and kept apart from the world itself.

export const MemoryFact = z.object({
	day: z.int().min(1), // the game day it happened
	kind: z.enum(['built', 'helped', 'found', 'planted']),
	what: z.string(), // a blueprint, catalogue or crop id
	near: z.string().optional(), // a place id (sim/places.ts)
	with: z.literal('child').optional()
});
export type MemoryFact = z.infer<typeof MemoryFact>;

const facts = z.array(MemoryFact).default([]);
export const AiState = z.object({
	memory: z
		.object({ kopp: facts, tilk: facts, piilu: facts } satisfies Record<RobotId, unknown>)
		.prefault({}),
	favourites: z.record(z.string(), z.int().min(0)).default({}) // "tower": 5, from facts too old to keep
});
export type AiState = z.infer<typeof AiState>;

/** The memory in a parsed file or reply. A missing or damaged one is an empty memory: the world matters more. */
export const aiStateOf = (json: unknown): AiState =>
	AiState.safeParse(json).data ?? AiState.parse({});
