import { env } from '../env.ts';
import { aiLog } from '../store/log.ts';
import { settingsStore } from '../store/settings.ts';
import { worlds } from '../store/worlds.ts';
import type { RobotId } from '#lib/shared/save.ts';
import type { ModelRef, Settings } from '#lib/shared/settings.ts';
import { refusal } from './budget.ts';
import { createGateway, defaultProvider } from './gateway.ts';
import { memorySummary, worldSummary } from './prompts/world.ts';

// The gateway of the running server.

export const gateway = createGateway({ settings: settingsStore, log: aiLog, env });

/** The world the game has open, in words. With `robot`, also what it remembers. A damaged world is a new island. */
export async function activeWorldSummary(robot?: RobotId) {
	const { activeWorld: id } = await settingsStore.load();
	const world = await worlds.load(id).catch(() => null);
	const memory = robot && world && memorySummary(await worlds.loadAi(id), world.clock.day, robot);
	return [worldSummary(world), memory].filter(Boolean).join('\n');
}

/** Whether the server has what the model needs: `claude`, a key or a server address. Never the key itself. */
export const canReach = (ref: ModelRef) => defaultProvider(ref, env) !== null;

/** Whether the child can ask for anything at all now: the ✨ card is there only then. */
export function aiOn(s: Settings, now = new Date()) {
	const provider = defaultProvider(s.ai.planner, env);
	return provider !== null && refusal(s, now, provider.id === 'claude-code') === null;
}
