import { kopp } from '#lib/i18n/lines/kopp.ts';
import { tilk } from '#lib/i18n/lines/tilk.ts';
import type { Plan, PlanPart } from '#lib/shared/plan.ts';

// The offline matcher: Estonian word stems → blueprints and catalogue objects, with no AI and no cost
// (doc/plan/04-ai-agents.md › When AI is off). A request it fully understands ("ehita suur puumaja ja
// kolm liumäge") is `exact`, and the server answers it without asking the model.

// Each stem matches the start of a word, longest first, so "puumaja" is a treehouse, not a tree.
export const TEMPLATES: Record<string, string> = {
	puumaj: 'treehouse',
	maja: 'house',
	maju: 'house',
	liumäetorn: 'slideTower',
	torn: 'tower',
	sild: 'bridge',
	silla: 'bridge',
	sildu: 'bridge',
	bassein: 'pool',
	ujula: 'pool',
	loomaaed: 'animalPen',
	aed: 'fenceRing',
	aia: 'fenceRing',
	loss: 'castle',
	lossi: 'castle',
	teerad: 'path',
	rada: 'path',
	raja: 'path',
	ramp: 'ramp',
	rambi: 'ramp',
	koonus: 'cones',
	lomp: 'puddle',
	lombi: 'puddle'
};
const OBJECTS: Record<string, string> = {
	puu: 'tree',
	lill: 'flower',
	põõsa: 'bush',
	kivi: 'rock',
	seen: 'mushroom',
	seene: 'mushroom',
	seeni: 'mushroom',
	tara: 'fence',
	porgand: 'carrots',
	kanala: 'coop',
	kanamaj: 'coop',
	hein: 'hay',
	kaev: 'well',
	liumä: 'slide',
	kiik: 'swing',
	batuut: 'trampoline',
	karussell: 'carousel',
	liivakast: 'sandbox',
	auto: 'car',
	paat: 'boat',
	õhupall: 'balloon',
	rakett: 'rocket',
	raketi: 'rocket',
	rong: 'train',
	uks: 'door',
	ukse: 'door',
	aken: 'window',
	akna: 'window',
	trepp: 'stairs',
	trepi: 'stairs',
	lamp: 'lamp',
	lambi: 'lamp',
	voodi: 'bed',
	lipp: 'flag',
	lipu: 'flag'
};
const NUMBERS: Record<string, number> = {
	üks: 1,
	ühe: 1,
	kaks: 2,
	kahe: 2,
	kolm: 3,
	neli: 4,
	nelja: 4,
	viis: 5,
	viie: 5
};
export const BIG = ['suur', 'hiigla', 'kõrge', 'pikk', 'pika'];
export const SMALL = ['väike', 'väikse', 'pisike', 'madal'];
// Words that change nothing: verbs, "me", "and", the robots' names…
export const FILLER = new Set(
	(
		'ehita ehitage ehitaks ehitad tee teeme teha palun mulle meile mul ma mina me tahan tahaks tahaksin ' +
		'soovin sooviks ja ning kus on ka see seal siia sinna kas sa sina saad saaksid uus uue uut ilus ilusa ' +
		'äge ägeda koos juurde kõrvale kõrval lähedale lähedal selle sellele mis millel kopp tilk piilu hei tere ' +
		'istuta pane panna tahad üks üht ühte tore toreda aitäh aitähh'
	).split(' ')
);

const stems = (table: Record<string, string>) =>
	Object.keys(table).toSorted((a, b) => b.length - a.length);
const TEMPLATE_STEMS = stems(TEMPLATES);
const OBJECT_STEMS = stems(OBJECTS);
const find = (word: string, list: string[]) => list.find((s) => word.startsWith(s));

/** A part's size words as blueprint parameters. */
export function sized(template: string, size: 'S' | 'M' | 'L'): PlanPart['params'] {
	const by: Record<string, [string, Record<'S' | 'M' | 'L', string>]> = {
		treehouse: ['size', { S: 'S', M: 'M', L: 'L' }],
		tower: ['height', { S: '5', M: '8', L: '14' }],
		castle: ['size', { S: '9', M: '11', L: '15' }],
		house: ['floors', { S: '1', M: '1', L: '2' }],
		pool: ['w', { S: '4', M: '6', L: '10' }]
	};
	const p = by[template];
	return p && size !== 'M' ? [{ name: p[0], value: p[1][size] }] : [];
}

export interface Match {
	plan: Plan;
	exact: boolean; // every word was understood
	line: string; // the voice id of `plan.say`
}

/** The plan for a request, or null when it names nothing the robots can make. */
export function offlineMatch(text: string): Match | null {
	const words = text.toLocaleLowerCase('et').match(/[\p{L}\d]+/gu) ?? [];
	const parts: PlanPart[] = [];
	const objects: Plan['objects'] = [];
	let [count, size, unknown] = [1, 'M' as 'S' | 'M' | 'L', 0];
	for (const word of words) {
		const template = find(word, TEMPLATE_STEMS);
		const object = template ? undefined : find(word, OBJECT_STEMS);
		if (template)
			for (let i = 0; i < count && parts.length < 12; i++)
				parts.push({
					template: TEMPLATES[template],
					params: sized(TEMPLATES[template], size),
					...{ x: parts.length * 14, z: 0, attach: 'none', to: 0 }
				});
		else if (object) objects.push({ def: OBJECTS[object], count });
		else if (word in NUMBERS || /^\d+$/.test(word))
			count = Math.min(10, Math.max(1, NUMBERS[word] ?? Number(word)));
		else if (BIG.some((s) => word.startsWith(s))) size = 'L';
		else if (SMALL.some((s) => word.startsWith(s))) size = 'S';
		else if (!FILLER.has(word)) unknown++;
		if (template || object) [count, size] = [1, 'M'];
	}
	if (!parts.length && !objects.length) return null;
	const planting =
		!parts.length && objects.every((o) => ['tree', 'flower', 'carrots'].includes(o.def));
	const robot = planting ? 'tilk' : 'kopp';
	const say = (planting ? tilk : kopp).ok1[1];
	return {
		plan: {
			robot,
			intent: planting ? 'plant' : 'build',
			say,
			build: { name: '', parts },
			objects: objects.slice(0, 10),
			helpers: []
		},
		exact: unknown === 0,
		line: `${robot}.ok1`
	};
}
