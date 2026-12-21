import { env } from '../env.ts';
import { aiLog } from '../store/log.ts';
import { settingsStore } from '../store/settings.ts';
import { worlds } from '../store/worlds.ts';
import type { ModelRef } from '#lib/shared/settings.ts';
import { createGateway, defaultProvider } from './gateway.ts';
import { worldSummary } from './prompts/world.ts';

// The gateway of the running server.

export const gateway = createGateway({ settings: settingsStore, log: aiLog, env });

/** The summary of the world the game has open. A missing or damaged world is a new island. */
export async function activeWorldSummary() {
	const { activeWorld: id } = await settingsStore.load();
	const world = await worlds.load(id).catch(() => null);
	return worldSummary(world, await worlds.loadAi(id));
}

/** Whether the server has what the model needs: a key, or a server address. Never the key itself. */
export const canReach = (ref: ModelRef) => defaultProvider(ref, env) !== null;
