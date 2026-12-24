import { P1, type Job, type RobotId, type Vec3 } from '#lib/shared/save.ts';
import { RIPE, SOWN, WATERED, stageOf } from './farm.ts';
import { playerOf } from './players.ts';
import { LEADING } from './robots/lead.ts';
import { assign, drop } from './robots/orders.ts';
import { say } from './robots/speak.ts';
import { groundAt } from './robots/walk.ts';
import { beside } from './spots.ts';
import { COLORS, MATERIALS, SIZE, setObject, type Robot, type World } from './world.ts';
import { hypot } from './hypot.ts';

// The first five minutes (doc/plan/02-child-experience.md › D): one world event in steps. Each step
// says its lines, shows its controls and waits for the child. A child who does nothing loses
// nothing: every 20 seconds the robot comes over and asks again. The step is saved, so a reload
// carries on where it was. While it runs, the clock stands still and the robots keep to it.

export type Control = 'look' | 'build' | 'catalog' | 'robots' | 'undo' | 'stop';

/** Where the pointing hand goes: a button's test id, 'ahead' (the ground in front of the avatar),
 * 'target' (the step's object), `object:<id>` or `robot:<id>`. The first that can be shown. */
export type Mark = string;

export interface Intro {
	step: string;
	base: number; // how many building blocks there were when the child started to build
	target?: string; // the object the step is about
	wait: number; // ticks in this step (not saved)
	entered: boolean; // its lines are said (not saved: a reload says them again)
}

interface Step {
	id: string;
	who: RobotId; // who talks, and who comes over when the child does nothing
	lines?: string[];
	nudge?: string; // what it says when it comes over; the last line if not given
	unlock?: Control[]; // shown from this step on
	marks?: Mark[];
	cards?: string[]; // blueprints to choose from
	skip?(world: World): boolean; // nothing to do here (an older world)
	start?(world: World, intro: Intro): void;
	done(world: World, intro: Intro): boolean;
	end?(world: World, intro: Intro): void;
}

const NUDGE = 20 * 20; // ticks
const NEAR = 2.5; // blocks between the child and Kopp that count as "here"
const HELLO = 8 * 20; // ticks of the fly-in and the first line

const robotOf = (world: World, id: RobotId) => world.robots.find((r) => r.id === id);
/** The five minutes are the first player's: the child whose island it is. */
const child = (world: World) => playerOf(world, P1).pos;
const childCell = (world: World) => child(world).map(Math.floor) as Vec3;
const apart = (a: readonly number[], b: readonly number[]) => hypot(a[0] - b[0], a[2] - b[2]);
const busy = (world: World) => world.robots.some((r) => r.queue.some((j) => j.source === 'child'));
const trampoline = (world: World) => world.treasures.find((t) => t.id === 'trampoline' && !t.found);

/** Building blocks on the island. */
export function countBlocks(world: World): number {
	let n = 0;
	for (const b of world.blocks) if (b >= 1 && b <= COLORS * MATERIALS.length) n++;
	return n;
}

/** A cell on the ground `d` blocks from the child, towards (x, z). */
function nextToChild(world: World, [x, , z]: readonly number[], d: number): Vec3 {
	const [px, , pz] = child(world);
	const k = d / (apart([x, 0, z], [px, 0, pz]) || 1);
	const cx = Math.min(SIZE[0] - 2, Math.max(1, Math.floor(px + (x - px) * k)));
	const cz = Math.min(SIZE[2] - 2, Math.max(1, Math.floor(pz + (z - pz) * k)));
	return [cx, groundAt(world, cx, cz), cz];
}

function teleport(world: World, robot: Robot, [x, y, z]: Vec3) {
	robot.queue = robot.queue.filter((j) => j.source === 'child');
	drop(robot);
	robot.pos = [x + 0.5, y, z + 0.5];
}

/** Piilu shows the way to the trampoline's chest (robots/lead.ts), from where it is. */
function lead(world: World, piilu: Robot, step: number) {
	const job: Job = {
		id: `j${world.nextId++}`,
		source: 'reaction',
		cap: 'explore',
		args: { treasure: 'trampoline' },
		step
	};
	piilu.queue.unshift(job);
	drop(piilu);
}

export const STEPS: Step[] = [
	// AvatarPicker.svelte, before the world is drawn: chooseAvatar ends it.
	{ id: 'avatar', who: 'kopp', done: () => false },
	{
		id: 'hello',
		who: 'kopp',
		lines: ['hello'],
		start(world) {
			const [x, , z] = childCell(world);
			const kopp = robotOf(world, 'kopp');
			if (kopp) teleport(world, kopp, [x, groundAt(world, x, z - 6), z - 6]); // where the avatar looks
		},
		done: (_, intro) => intro.wait >= HELLO
	},
	{
		id: 'walk',
		who: 'kopp',
		lines: ['comeToMe'],
		nudge: 'iCome',
		marks: ['robot:kopp'],
		done: (world) => apart(robotOf(world, 'kopp')?.pos ?? child(world), child(world)) < NEAR,
		end: (world) => say(world, robotOf(world, 'kopp')!, 'arrived')
	},
	{
		id: 'choose',
		who: 'kopp',
		lines: ['whatToBuild'],
		cards: ['house', 'tower', 'slideTower'],
		done: busy,
		end: (world) => say(world, robotOf(world, 'kopp')!, 'goodChoice')
	},
	{ id: 'watch', who: 'kopp', done: (world) => !busy(world) },
	{
		id: 'blocks',
		who: 'kopp',
		lines: ['yourTurn', 'tapThere'],
		unlock: ['build'],
		marks: ['build-button', 'ahead'],
		start: (world, intro) => void (intro.base = countBlocks(world)),
		done: (world, intro) => countBlocks(world) >= intro.base + 3
	},
	{
		id: 'color',
		who: 'kopp',
		lines: ['nextColor'],
		marks: ['ahead'],
		done: (world, intro) => countBlocks(world) >= intro.base + 4
	},
	{
		id: 'tilk',
		who: 'tilk',
		lines: ['hello', 'thirsty', 'tapBed'],
		unlock: ['look'],
		marks: ['target'], // the camera turns to it (render/scene.ts)
		skip: (world) => ![...world.objects.values()].some((o) => o.defId === 'carrots'),
		start(world, intro) {
			const bed = [...world.objects.values()].find((o) => o.defId === 'carrots')!;
			intro.target = bed.id;
			setObject(world, bed.id, { ...bed, state: { ...bed.state, stage: SOWN } });
			assign(world, 'tilk', { cap: 'move', args: { to: beside(world, bed.at) } }, 'reaction');
		},
		done(world, intro) {
			const bed = world.objects.get(intro.target ?? '');
			return !bed || stageOf(bed) !== SOWN;
		},
		end(world, intro) {
			const bed = world.objects.get(intro.target ?? '');
			if (bed && stageOf(bed) === WATERED)
				setObject(world, bed.id, { ...bed, state: { ...bed.state, stage: RIPE } }); // they pop up
			say(world, robotOf(world, 'tilk')!, 'growing');
		}
	},
	{
		id: 'piilu',
		who: 'piilu',
		lines: ['found', 'comeSee'],
		marks: ['object:chest-trampoline'],
		skip: (world) => !trampoline(world) || !robotOf(world, 'piilu'),
		start(world, intro) {
			intro.target = 'chest-trampoline'; // the camera turns to it
			const piilu = robotOf(world, 'piilu')!;
			const [x, , z] = childCell(world);
			teleport(world, piilu, nextToChild(world, [x + 3, 0, z + 1], 3)); // out of the bushes
			lead(world, piilu, LEADING);
		},
		done: (world) => !trampoline(world)
	},
	{
		id: 'order',
		who: 'kopp',
		lines: ['buildMore'],
		unlock: ['catalog', 'robots', 'undo', 'stop'],
		done: busy
	}
];

const stepOf = (id: string) => STEPS.find((s) => s.id === id);
export const isStep = (id: unknown) => typeof id === 'string' && stepOf(id) !== undefined;

/** What the screen needs to know about a step. */
export function introScreen(id: string) {
	const i = STEPS.findIndex((s) => s.id === id);
	const unlocked = STEPS.slice(0, i + 1).flatMap((s) => s.unlock ?? []);
	return { step: id, unlocked, marks: STEPS[i]?.marks ?? [], cards: STEPS[i]?.cards ?? [] };
}

/** Starts the intro from the beginning (a new world, or the parent's "Alusta tutvustust uuesti"). */
export function beginIntro(world: World) {
	world.intro = { step: STEPS[0].id, base: 0, wait: 0, entered: false };
}

/** On to the next step. `now`: it starts in the same tick, so nothing the child does falls between. */
function next(world: World, now = false) {
	const intro = world.intro!;
	const i = STEPS.findIndex((s) => s.id === intro.step) + 1;
	world.intro =
		i < STEPS.length ? { step: STEPS[i].id, base: intro.base, wait: 0, entered: false } : null;
	if (now) tickIntro(world);
}

/** The avatar a player chose. The child's own ends the first step. */
export function chooseAvatar(world: World, by: string, look: number, color: number): boolean {
	if (![look, color].every(Number.isInteger) || look < 0 || look > 5 || color < 0 || color > 7)
		return false;
	playerOf(world, by).avatar = { look, color };
	if (by === P1 && world.intro?.step === 'avatar') next(world);
	return true;
}

/** Once a tick, while the intro runs. */
export function tickIntro(world: World) {
	const intro = world.intro;
	const step = intro && stepOf(intro.step);
	if (!intro || !step) return void (world.intro = null);
	if (step.id === 'avatar') return;
	const who = robotOf(world, step.who);
	if (!intro.entered) {
		if (step.skip?.(world)) return next(world, true);
		intro.entered = true;
		intro.wait = 0;
		step.start?.(world, intro);
		if (who) for (const line of step.lines ?? []) say(world, who, line);
		return;
	}
	if (step.done(world, intro)) {
		step.end?.(world, intro);
		return next(world, true);
	}
	if (++intro.wait % NUDGE || !who || who.queue.length || !step.lines) return;
	// The child has not done it: the robot comes over and asks again. Piilu shows the way again.
	if (step.id === 'piilu') return lead(world, who, 1);
	say(world, who, step.nudge ?? step.lines.at(-1)!);
	const to = nextToChild(world, who.pos, 1.5);
	assign(world, who.id, { cap: 'move', args: { to } }, 'reaction');
}
