import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { bedsAt, SOWN } from '../farm.ts';
import type { Reason } from '../rules.ts';
import { isNight, type Robot, type World } from '../world.ts';
import { MENU, taskFor, type JobWord } from './menu.ts';
import { assign } from './orders.ts';
import { findSite, planAt } from './site.ts';
import { say } from './speak.ts';
import type { Task } from './validate.ts';
import { hypot } from '../hypot.ts';

// Robot school (doc/plan/09-reading.md › Learning AI agents): a row of 3 to 5 cards that one robot does in
// order, exactly as they lie, also when that is silly. Each card becomes a job only when its turn comes, so
// what the cards before it did decides what it finds. What can't be done gets a kind line, and the row goes on.

export const CONDITIONS = ['night', 'thirsty', 'hen'] as const;
export type Condition = (typeof CONDITIONS)[number];
export interface Card {
	job: JobWord;
	thing: string | null; // null for a job that needs none
	when: Condition | null; // "kui … siis …": done only if this is so when its turn comes
}
export interface Row {
	robot: RobotId;
	cards: Card[];
	near: Vec3; // where to build and plant
	by: string; // the player who laid it
	at: number; // the card being done
	jobs: string[] | null; // that card's jobs in the robot's queue. Null: it has not begun
	silly: boolean; // something was to be watered or picked before it was planted
}

export const SHORTEST = 3;
export const LONGEST = 5;
const BEAT = 30; // ticks between two cards, so that the child sees which one comes next
const HELLO = 60; // ticks before the first card: the robot says what it is about to do
const NEAR = 6; // blocks: a hen this close to the robot is near

/** Every card a robot can have in a row. ("Aita" is about a build going on, so it is not here.) */
export const cardsOf = (robot: RobotId): Card[] =>
	(Object.entries(MENU[robot]) as [JobWord, readonly string[]][])
		.filter(([job]) => job !== 'help')
		.flatMap(([job, things]) =>
			(things.length ? things : [null]).map((thing) => ({ job, thing, when: null }))
		);

const canDo = (robot: RobotId, { job, thing, when }: Card) =>
	(when === null || CONDITIONS.includes(when)) &&
	cardsOf(robot).some((c) => c.job === job && c.thing === thing);

export function startRow(
	world: World,
	id: string,
	cards: Card[],
	near: Vec3,
	by: string
): Reason | null {
	const robot = world.robots.find((r) => r.id === id);
	if (!robot) return 'unknownRobot';
	if (world.intro) return 'notYet';
	if (cards.length < SHORTEST || cards.length > LONGEST) return 'badArgs';
	if (!cards.every((c) => canDo(robot.id, c))) return 'cannot';
	if (cards.filter((c) => c.when).length > 1) return 'badArgs';
	world.row = { robot: robot.id, cards, near, by, at: 0, jobs: null, silly: false };
	robot.pause = HELLO; // instead of any rest
	say(world, robot, 'rowStart');
	return null;
}

const holds = (world: World, robot: Robot, when: Condition): boolean => {
	if (when === 'night') return isNight(world);
	if (when === 'thirsty') return bedsAt(world, SOWN).length > 0;
	return world.animals.some(
		({ kind, pos }) => kind === 'hen' && hypot(pos[0] - robot.pos[0], pos[2] - robot.pos[2]) <= NEAR
	);
};

/** The card's task as the island is now, or the line (a voice id) that says why there is none. */
function taskOf(world: World, { robot, near, by }: Row, { job, thing }: Card): Task | string {
	if (job !== 'build') return taskFor(world, { robot, job, thing }, near, by);
	const cell = findSite(world, thing!, near);
	const site = cell && planAt(world, thing!, cell);
	return site ? { cap: 'build', args: { blueprint: thing, at: site.at } } : 'kopp.noRoom';
}

/** The robot says a line instead of the job. It shrugs, beside the bed when it is about one. */
function shrug(world: World, robot: Robot, { job }: Card, line: string): Task {
	const far = ([x, , z]: Vec3) => hypot(x - robot.pos[0], z - robot.pos[2]);
	const beds = [...world.objects.values()].filter((o) => o.defId === 'carrots');
	const [bed] = beds.toSorted((a, b) => far(a.at) - far(b.at));
	const at = job === 'water' || job === 'harvest' ? bed?.at : undefined;
	return { cap: 'talk', args: { line, shrug: true, at } };
}

function begin(world: World, robot: Robot, row: Row) {
	const card = row.cards[row.at];
	const before = new Set(robot.queue.map((j) => j.id));
	if (card.when && !holds(world, robot, card.when))
		assign(world, robot.id, { cap: 'talk', args: { line: `${robot.id}.skip` } });
	else {
		const task = taskOf(world, row, card);
		if (task === 'tilk.emptyBed') row.silly = true;
		if (typeof task === 'string') assign(world, robot.id, shrug(world, robot, card, task));
		else if (assign(world, robot.id, task))
			assign(world, robot.id, shrug(world, robot, card, `${robot.id}.failed`));
	}
	row.jobs = robot.queue.map((j) => j.id).filter((id) => !before.has(id));
}

/** Before the robots think: gives the next card once the last one is done. */
export function tickRow(world: World) {
	const { row } = world;
	const robot = row && world.robots.find((r) => r.id === row.robot);
	if (!robot) return;
	if (!row.jobs) {
		if (!robot.pause) begin(world, robot, row);
		return;
	}
	if (robot.pause || robot.queue.some((j) => row.jobs!.includes(j.id))) return; // it may still be shrugging
	row.jobs = null;
	robot.pause = BEAT;
	robot.activity = 'idle';
	if (++row.at < row.cards.length) return;
	world.row = null;
	say(world, robot, row.silly ? 'rowSwap' : 'rowDone');
}
