import type { AiState } from '#lib/shared/ai-state.ts';
import type { RobotId, WorldSave } from '#lib/shared/save.ts';
import { memoryLines } from '#lib/sim/robots/memory.ts';

// The short world summary sent with each request: the day, what stands on the island, and what the
// robots remember (made from game events, never from the child's words: 04 › Memory).

export function worldSummary(world: WorldSave | null): string {
	if (!world) return 'A new island: nothing is built yet.';
	const counts: Record<string, number> = {};
	for (const o of world.objects) counts[o.defId] = (counts[o.defId] ?? 0) + 1;
	const things = Object.entries(counts)
		.toSorted((a, b) => b[1] - a[1])
		.slice(0, 12)
		.map(([id, n]) => `${id}×${n}`);
	return [
		`Game day ${world.clock.day}.`,
		`On the island: ${things.join(', ') || 'nothing yet'}.`
	].join('\n');
}

/** What a robot remembers doing with the child, newest first, or "" when there is nothing. */
export function memorySummary(ai: AiState, today: number, robot: RobotId): string {
	const lines = memoryLines(ai, today, robot);
	return lines.length ? ['You remember:', ...lines.map((l) => `- ${l}`)].join('\n') : '';
}
