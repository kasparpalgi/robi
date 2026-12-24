import { Settings } from '#lib/shared/settings.ts';
import { createJsonStore } from './json.ts';

/** `data/settings.json`: what the parent has set for everybody. Each child's own is in `profiles.json`. */
export const createSettingsStore = (dir: string) =>
	createJsonStore(dir, 'settings.json', (raw) => Settings.parse(raw));

export const settingsStore = createSettingsStore(process.env.DATA_DIR ?? './data');
