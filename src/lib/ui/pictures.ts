import { et } from '#lib/i18n/et.ts';
import type { Condition } from '#lib/sim/robots/row.ts';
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

/** The avatar colours, by their place in the block palette (et.colors). */
export const AVATAR_COLORS = [0, 1, 2, 4, 5, 6, 8, 9];

/** Wood, stone, glass, candy. */
export const MATERIAL_ICONS = ['🪵', '🪨', '🧊', '🍬'];

export const WHEN_ICONS: Record<Condition, string> = { night: '🌙', thirsty: '🥕', hen: '🐔' };

export const thingName = (id: string) => ({ ...et.things, ...et.places })[id as 'house'];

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
