import type { et } from '#lib/i18n/et.ts';
import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { blueprints } from '../blueprints/index.ts';
import { defOf } from '../catalog/index.ts';
import { EMPTY, RIPE, SOWN, WATERED, bedsAt } from '../farm.ts';
import { cellOf } from '../path.ts';
import { playerOf } from '../players.ts';
import { placesOf, type Place } from '../places.ts';
import { beside, flatSpot } from '../spots.ts';
import { toHelp } from './help.ts';
import type { World } from '../world.ts';
import type { Task } from './validate.ts';
import { hypot } from '../hypot.ts';

// The words of the command builder: [robot] + [job] + [thing]. Only what works is on offer, so a
// child never picks something a robot cannot do. (`help` shows only while there is a build to help with.)

export type JobWord = keyof typeof et.jobs;
export interface Order {
	robot: RobotId;
	job: JobWord;
	thing: string | null; // null for a job that needs none
}

export const MENU: Record<RobotId, Partial<Record<JobWord, readonly string[]>>> = {
	kopp: { build: Object.keys(blueprints), transport: ['blocks'], help: [], come: [] },
	tilk: { plant: ['carrot', 'flower', 'tree'], water: [], harvest: [], help: [], come: [] },
	piilu: {
		explore: ['beach', 'cave', 'forest', 'lake', 'hill'],
		transport: ['blocks'],
		help: [],
		come: []
	}
};

/** The catalogue object behind each thing that Tilk plants. */
export const PLANTS = { carrot: 'carrots', flower: 'flower', tree: 'tree' } as const;

/** The voice id of the finished command: "Kopp ehitab puumaja." */
export const sentenceOf = ({ robot, job, thing }: Order) => `sentences.${robot}.${thing ?? job}`;

/** What the robot says when it gets the job. (A build has its own lines.) */
export function answerOf({ robot, job }: Order): string {
	if (job === 'come' || job === 'help') return `${robot}.onMyWay`;
	return job === 'plant' || job === 'transport' ? `${robot}.ok2` : `${robot}.ok1`;
}

/**
 * The task for a finished command of the player `by`, round `near`. When there is nothing to do, the line (a voice id)
 * that says why. A build is not here: the child picks its spot first (site.ts).
 */
export function taskFor(
	world: World,
	{ robot, job, thing }: Order,
	near: Vec3,
	by: string
): Task | string {
	const far = ([x, , z]: Vec3) => hypot(x - near[0], z - near[2]);
	const bed = (stage: number) =>
		bedsAt(world, stage).toSorted((a, b) => far(a.at) - far(b.at))[0]?.id;
	const here = () => beside(world, cellOf(playerOf(world, by).pos));
	switch (job) {
		case 'come':
			return { cap: 'move', args: { to: here() } };
		case 'help': {
			const task = toHelp(world, robot);
			return task ? { cap: 'help', args: { task } } : `${robot}.greet1`; // "what shall we do?"
		}
		case 'transport':
			return { cap: 'transport', args: { what: 'blocks', to: here() } };
		case 'explore':
			return { cap: 'explore', args: { to: placesOf(world)[thing as Place], place: thing } };
		case 'water': {
			const dry = bed(SOWN);
			if (dry) return { cap: 'water', args: { bed: dry } };
			return bed(WATERED) || bed(RIPE) ? 'tilk.alreadyWet' : 'tilk.emptyBed';
		}
		case 'harvest': {
			const ripe = bed(RIPE);
			if (ripe) return { cap: 'harvest', args: { bed: ripe } };
			return bed(SOWN) || bed(WATERED) ? 'tilk.waitGrow' : 'tilk.emptyBed';
		}
		case 'plant': {
			const empty = thing === 'carrot' && bed(EMPTY);
			if (empty) return { cap: 'plant', args: { what: 'carrot', bed: empty } };
			const [w, , d] = defOf(PLANTS[thing as keyof typeof PLANTS])!.footprint;
			const at = flatSpot(world, w, d, near);
			return at ? { cap: 'plant', args: { what: thing, at } } : 'tilk.noRoom';
		}
		default:
			return 'kopp.failed';
	}
}
