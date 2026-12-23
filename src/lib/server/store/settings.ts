import { isoDay } from '#lib/shared/learning.ts';
import { Settings } from '#lib/shared/settings.ts';
import { createJsonStore } from './json.ts';

/** `data/settings.json`. A new day starts with no play time and no extra minutes. */
export const createSettingsStore = (dir: string, now: () => Date = () => new Date()) =>
	createJsonStore(dir, 'settings.json', (raw) => {
		const s = Settings.parse(raw);
		const date = isoDay(now());
		if (s.usage.date !== date) {
			s.usage = { date, seconds: 0 };
			s.session.extraToday = 0;
		}
		return s;
	});

export const settingsStore = createSettingsStore(process.env.DATA_DIR ?? './data');
