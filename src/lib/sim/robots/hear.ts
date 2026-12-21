import { paramsOf, type Plan } from '#lib/shared/plan.ts';
import type { RobotId } from '#lib/shared/save.ts';
import { MENU, PLANTS, type JobWord, type Order } from './menu.ts';
import { BIG, FILLER, SMALL, TEMPLATES, sized } from './offlineMatch.ts';

// What the child said → an order of the command builder, with no AI. Speech recognition gets about 1 word
// in 6 of a child's wrong, so a word may differ by a letter or two ("ehida torm" is "ehita torn"). The
// child sees the order in pictures and says ✔ before anything happens, so a wrong guess costs little.

export interface HeardOrder extends Order {
	params: Record<string, string | number>; // of the blueprint: "suur" and "väike"
}

/** The start of a word → what it means. */
const ROBOTS: Record<string, RobotId> = { kopp: 'kopp', tilk: 'tilk', piilu: 'piilu' };
const JOBS: Record<string, JobWord> = {
	ehita: 'build',
	tee: 'build',
	teha: 'build',
	too: 'transport',
	tooge: 'transport',
	tule: 'come',
	istuta: 'plant',
	kasta: 'water',
	korja: 'harvest',
	uuri: 'explore'
};
const THINGS: Record<string, string> = {
	...TEMPLATES,
	liumä: 'slideTower', // the only build with a slide
	klots: 'blocks',
	porgand: 'carrot',
	lill: 'flower',
	puu: 'tree',
	rand: 'beach',
	ranna: 'beach',
	koobas: 'cave',
	koopa: 'cave',
	mets: 'forest',
	järv: 'lake',
	mägi: 'hill',
	mäge: 'hill',
	mäe: 'hill'
};

/** How many letters to change, add or drop to turn `a` into `b`. */
function distance(a: string, b: string): number {
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const next = [i];
		for (let j = 1; j <= b.length; j++)
			next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
		row = next;
	}
	return row[b.length];
}

const slack = (stem: string) => (stem.length < 4 ? 0 : stem.length < 6 ? 1 : 2);

/** The stem a word starts with, or nearly starts with. The longest exact one wins, then the nearest. */
function nearest(word: string, stems: string[]): string | null {
	const exact = stems.filter((s) => word.startsWith(s)).toSorted((a, b) => b.length - a.length)[0];
	if (exact) return exact;
	let best: [stem: string | null, off: number] = [null, Infinity];
	for (const stem of stems)
		for (const cut of [-1, 0, 1]) {
			const off = distance(word.slice(0, stem.length + cut), stem);
			if (off <= slack(stem) && off < best[1]) best = [stem, off];
		}
	return best[0];
}

const ALL = Object.keys({ ...ROBOTS, ...JOBS, ...THINGS });
const COMPOUNDS = Object.keys(THINGS);

/** "uurikoobast" → "uuri", "koobast": a command that ran into the next word. */
function unglue(word: string): string[] {
	const first = Object.keys({ ...ROBOTS, ...JOBS }).find(
		(s) => word.startsWith(s) && ALL.some((t) => t.length > 3 && word.slice(s.length).startsWith(t))
	);
	return first ? [first, word.slice(first.length)] : [word];
}

/** The words, with a compound put back together: "puu maja" → "puumaja". */
function wordsOf(text: string): string[] {
	const words = (text.toLocaleLowerCase('et').match(/\p{L}+/gu) ?? []).flatMap(unglue);
	return words.flatMap((w, i) => {
		const joins = (a = '', b = '') =>
			a && b && COMPOUNDS.some((s) => s.length > a.length && (a + b).startsWith(s));
		if (joins(words[i - 1], w)) return [];
		return joins(w, words[i + 1]) ? [w + words[i + 1]] : [w];
	});
}

/** The order that fits the words best, or null when they name no job the robots know. */
export function hearOrder(text: string): HeardOrder | null {
	const words = wordsOf(text);
	const robots = new Set<RobotId>();
	const jobs = new Set<JobWord>();
	const things: string[] = [];
	let size: 'S' | 'M' | 'L' = 'M';
	for (const word of words) {
		if (BIG.some((s) => word.startsWith(s))) size = 'L';
		else if (SMALL.some((s) => word.startsWith(s))) size = 'S';
		else {
			const known = Object.hasOwn(JOBS, word) || Object.hasOwn(ROBOTS, word);
			const stem = known || !FILLER.has(word) ? nearest(word, ALL) : null;
			if (!stem) continue;
			if (Object.hasOwn(ROBOTS, stem)) robots.add(ROBOTS[stem]);
			else if (Object.hasOwn(JOBS, stem)) jobs.add(JOBS[stem]);
			else things.push(THINGS[stem]);
		}
	}
	// "Liumäega torn" is one thing, and in "ehita tee" the second word is a road.
	if (things.includes('slideTower') && things.includes('tower')) things.unshift('slideTower');
	if (!things.length && words.includes('tee') && words.some((w) => w.startsWith('ehita')))
		things.push('path');

	// Every order there is: the job counts most, then the thing (the first one said), then the robot.
	let best: [order: Order | null, score: number] = [null, 0];
	for (const [robot, menu] of Object.entries(MENU) as [RobotId, (typeof MENU)[RobotId]][])
		for (const [job, list] of Object.entries(menu) as [JobWord, readonly string[]][])
			for (const thing of list.length ? list : [null]) {
				const at = thing ? things.indexOf(thing) : -1;
				if (thing ? at < 0 : !jobs.has(job)) continue;
				const score =
					(jobs.has(job) ? 4 : 0) + (at < 0 ? 0 : 3 - at / 10) + (robots.has(robot) ? 1 : 0);
				if (score > best[1]) best = [{ robot, job, thing }, score];
			}
	const order = best[0];
	if (!order) return null;
	const build = order.job === 'build' && order.thing;
	return { ...order, params: build ? paramsOf({ params: sized(build, size) }) : {} };
}

/** An AI plan as an order: its first structure or plant. Null when it has none. */
export function orderOf(plan: Plan): HeardOrder | null {
	const part = plan.build.parts[0];
	if (part) return { robot: 'kopp', job: 'build', thing: part.template, params: paramsOf(part) };
	const plants = Object.entries(PLANTS);
	const plant = plan.objects.flatMap((o) => plants.find(([, def]) => def === o.def) ?? [])[0];
	return plant ? { robot: 'tilk', job: 'plant', thing: plant, params: {} } : null;
}
