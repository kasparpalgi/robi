import type { MemoryFact } from '#lib/shared/ai-state.ts';
import type { RobotId } from '#lib/shared/save.ts';
import { dayOf, type World } from '../world.ts';

// What the robots remember: facts from game events (doc/plan/04-ai-agents.md › Memory).

export const MAX_FACTS = 30; // for each robot

/** Files a fact. The oldest one over the limit only counts on as a favourite. */
export function remember(world: World, robot: RobotId, fact: Omit<MemoryFact, 'day'>) {
	const facts = world.ai.memory[robot];
	facts.push({ day: dayOf(world), ...fact });
	if (facts.length <= MAX_FACTS) return;
	const { what } = facts.shift()!;
	world.ai.favourites[what] = (world.ai.favourites[what] ?? 0) + 1;
}

// The lines that begin with "Eile…" (yesterday), and what each is about.
const LINES: [RobotId, MemoryFact['kind'], string | null, string][] = [
	['kopp', 'built', 'treehouse', 'memTreehouse'],
	['kopp', 'built', 'house', 'memHouse'],
	['kopp', 'built', 'tower', 'memTower'],
	['piilu', 'found', null, 'memTreasure'],
	['tilk', 'planted', 'carrot', 'memPlanted'],
	['tilk', 'planted', 'flower', 'memFlowers']
];

/** A line about something done together with the child yesterday, and who says it. */
export function recall(world: World): { robot: RobotId; line: string } | null {
	const yesterday = dayOf(world) - 1;
	for (const [robot, kind, what, line] of LINES)
		if (
			world.ai.memory[robot].some(
				(f) => f.day === yesterday && f.with && f.kind === kind && (!what || f.what === what)
			)
		)
			return { robot, line };
	return null;
}
