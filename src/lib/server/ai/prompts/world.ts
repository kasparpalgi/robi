import type { AiState } from '#lib/shared/ai-state.ts';
import type { WorldSave } from '#lib/shared/save.ts';

// The short world summary sent with each request: the day, what stands on the island, and what the
// robots remember (made from game events, never from the child's words: 04 › Memory).

export function worldSummary(world: WorldSave | null, ai: AiState): string {
	if (!world) return 'A new island: nothing is built yet.';
	const counts: Record<string, number> = {};
	for (const o of world.objects) counts[o.defId] = (counts[o.defId] ?? 0) + 1;
	const things = Object.entries(counts)
		.toSorted((a, b) => b[1] - a[1])
		.slice(0, 12)
		.map(([id, n]) => `${id}×${n}`);
	const memory = Object.entries(ai.memory).flatMap(([robot, facts]) =>
		facts
			.slice(-5)
			.map(
				(f) =>
					`- ${robot}, day ${f.day}: ${f.kind} ${f.what}${f.near ? ` near the ${f.near}` : ''}${f.with ? ' with the child' : ''}`
			)
	);
	return [
		`Game day ${world.clock.day}.`,
		`On the island: ${things.join(', ') || 'nothing yet'}.`,
		...(memory.length ? ['The robots remember:', ...memory] : [])
	].join('\n');
}
