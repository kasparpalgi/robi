import type { JobWord } from '#lib/sim/robots/menu.ts';
import { PLANTS } from '#lib/sim/robots/menu.ts';

// The picture of each word of the command builder: an icon, or a key of `view.thumbs`.

export const JOB_ICONS: Record<JobWord, string> = {
	build: '🔨',
	transport: '📦',
	help: '🤝',
	come: '👋',
	plant: '🌱',
	water: '💧',
	harvest: '🧺',
	explore: '🔭'
};

const ICONS: Record<string, string> = {
	blocks: '🧱',
	beach: '🏖️',
	cave: '🕳️',
	forest: '🌲',
	lake: '🌊',
	hill: '⛰️'
};

export function pictureOf(job: JobWord, thing: string): { picture?: string; icon?: string } {
	if (job === 'build') return { picture: `build.${thing}` };
	return ICONS[thing] ? { icon: ICONS[thing] } : { picture: PLANTS[thing as keyof typeof PLANTS] };
}
