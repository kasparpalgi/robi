import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view, type Shown } from '#lib/game.svelte.ts';
import { act, myPlayer } from '#lib/me.ts';
import { tell } from '#lib/play-clock.ts';
import type { RaceKind } from '#lib/shared/save.ts';
import { canPlay, type Reads } from '#lib/shared/find.ts';
import type { Game, Hear } from '#lib/shared/together.ts';
import { laid } from '#lib/sim/aside.ts';
import { GAMES, KINDS } from '#lib/sim/races/index.ts';
import { forTwo, rideOf } from '#lib/sim/races/types.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import type { Together } from '#lib/together.ts';
import { createGarageTool } from './garageTool.ts';
import { createHandicap } from './handicap.ts';

const TELL = 0.1; // seconds between two words about where this player runs
const INVITED: Partial<Record<Game, string>> = {
	find: 'kopp.invitedFind',
	hands: 'kopp.invitedHands'
};

/**
 * The races (sim/race.ts), against a robot, the one at the same computer or a friend on another one: the 🏆 card, its buttons and its sounds.
 * How they go against the robots is written down for the child `who`. A friend is asked to "Loe ja leia" (findTool.ts) and to rock, paper, scissors (handsTool.ts) here too:
 * `reads` are the letters that this player knows, and `handsWithRobot` begins that one against Piilu.
 */
export function createRaceTool(
	world: World,
	deselect: () => void,
	together: Together | undefined,
	who: string | undefined,
	reads: () => Reads,
	handsWithRobot: () => void
) {
	const garage = createGarageTool(world, who);
	const [apart, beside] = [createHandicap(), createHandicap()]; // against a friend, and of two at this computer
	let telling = false;
	let since = 0;
	let hums = false; // the motor is on
	let pace = 0; // of the boat or the car, 0..1
	let was = [0, 0]; // where it was

	/** The card is about one of the races, and its robot says what to do there. */
	function choose(kind: Shown) {
		if (!view.challenge) return;
		view.challenge.kind = kind;
		if (kind === 'quest') return voice.say('tilk.jamGoal', 'tilk', true);
		if (kind === 'match') return voice.say('kopp.ballHow', 'kopp', true);
		if (kind === 'tag') return voice.say('tilk.tagHow', 'tilk', true);
		if (kind === 'voyage') return voice.say('piilu.voyageHow', 'piilu', true);
		if (kind === 'find') return voice.say('kopp.findGoal', 'kopp', true);
		if (kind === 'hands') return voice.say('piilu.handsHow', 'piilu', true);
		const { rival, lines } = GAMES[kind];
		voice.say(`${lines}Goal`, rival, true);
	}

	/** The motor of the child's own boat or car. */
	function hum(dt: number) {
		const { race } = world;
		const top = race && rideOf(race.game);
		if (!top || race.step === 'over') {
			if (hums) sfx.motor(null);
			hums = false;
			return;
		}
		const [x, , z] = myPlayer(world).pos;
		if (hums && dt) {
			const speed = Math.min(1, Math.hypot(x - was[0], z - was[1]) / dt / top);
			pace += (speed - pace) * (1 - Math.exp(-dt * 6)); // the world ticks more slowly than the screen
			sfx.motor(pace);
		}
		if (!hums) pace = 0;
		hums = true;
		was = [x, z];
	}

	/** Asks the friend to a race or to "Loe ja leia", or says yes to one: the server starts it when both have. */
	async function ask(kind: Game) {
		// To one who has asked, the server says it, and both hear.
		if (kind === 'find' && !view.invite && !canPlay(reads()))
			return voice.say('kopp.moreLetters', 'kopp', true);
		const { look, color } = myPlayer(world).avatar;
		const race = kind === 'find' || kind === 'hands' ? 'tower' : kind; // the friend may ask to a race at the same moment
		const goal = apart.goal(race, view.stars, 0);
		act(world, { t: 'leaveRace' }); // the last one may still be on show
		closePanels();
		view.invite = null;
		view.waiting = kind;
		const { car, road } = world.garage;
		const runner = { look, color, level: view.stars, goal, reads: reads(), car };
		if (!(await together?.say({ t: 'invite', kind, runner, road }))) view.waiting = null;
	}

	/** Out of the race with a friend, or no to one. */
	function part() {
		if (view.waiting || view.invite || world.race?.friend) void together?.say({ t: 'leave' });
		view.waiting = view.invite = null;
	}

	function hear(msg: Hear) {
		if (msg.t === 'others') {
			view.others = msg.count;
			if (!msg.count && view.rival === 'friend') view.rival = 'robot';
		}
		if (msg.t === 'invited' && !view.waiting) {
			view.invite = { kind: msg.kind, runner: msg.runner };
			if (world.race?.step !== 'run' && !world.intro)
				voice.say(INVITED[msg.kind] ?? 'kopp.invited', 'kopp', true);
		}
		if (msg.t === 'uninvited') {
			if (view.invite && view.garage) closePanels(); // this player was choosing a car for it
			view.invite = null;
		}
		if (msg.t === 'start') {
			const { kind, me, friend, road } = msg;
			view.waiting = view.invite = null;
			// Somebody of the family has begun football or tag meanwhile, or all are on the second island.
			if (laid(world)) return void together?.say({ t: 'leave' });
			view.rival = 'friend';
			deselect();
			act(world, { t: 'startRace', kind, level: me.level, goal: me.goal, friend, road });
			closePanels();
			voice.hush();
		}
		if (msg.t === 'at') act(world, { t: 'friendAt', at: msg.at, has: msg.has, done: msg.done });
		if (msg.t === 'won') {
			act(world, { t: 'raceWon', lane: msg.lane });
			apart.won(msg.lane);
		}
		if (msg.t === 'left') {
			view.waiting = null;
			if (world.race?.friend && world.race.step !== 'over') act(world, { t: 'leaveRace' });
		}
	}

	return {
		hear,
		garage,
		/** 🏆: a picture of every race and the stars won. It begins with the one that has the fewest. */
		open() {
			const open = view.challenge;
			act(world, { t: 'leaveRace' }); // the last one may still be on show
			closePanels();
			if (open) return;
			deselect();
			const won = {
				tower: 0,
				carrots: 0,
				chest: 0,
				boat: 0,
				rally: 0,
				tag: world.challenge.tag.won
			};
			for (const k of KINDS) won[k] = world.challenge[k].won;
			const kind = KINDS.reduce((a, b) => (won[b] < won[a] ? b : a));
			view.challenge = { kind, won };
			choose(kind);
		},
		choose,
		/** ▶ on the card or in the garage, or 🔁. From the card, the way to the rally goes through the garage. */
		start(kind: Game) {
			if (kind === 'rally' && view.challenge) return garage.open();
			if (kind === 'find' || view.invite?.kind === kind || (view.rival === 'friend' && view.others))
				return ask(kind);
			if (kind === 'hands') return handsWithRobot();
			const goal = (lane: number) => beside.goal(kind, view.stars, lane);
			const against =
				view.rival === 'mate' && view.pair
					? { level: view.stars, goal: goal(0), mate: goal(1) }
					: { level: view.raceLevel };
			act(world, { t: 'startRace', kind, ...against }, ({ ok }) => {
				if (!ok) return sfx.nope();
				closePanels();
				voice.hush(); // the countdown starts now
			});
		},
		/** ✔ to a friend who asks. To the rally one takes a car first. */
		accept() {
			if (view.invite?.kind === 'rally') garage.open();
			else if (view.invite) void ask(view.invite.kind);
		},
		part,
		/** ✖: back to the island. */
		leave() {
			part();
			act(world, { t: 'leaveRace' });
			closePanels();
		},
		/** Tells the friend where this player runs. One word at a time, so that they come in order. */
		frame(dt: number) {
			const { race } = world;
			hum(dt);
			since += dt;
			if (!race?.friend || race.step !== 'run' || telling || since < TELL) return;
			since = 0;
			telling = true;
			const { has, done } = race.sides[0];
			const at = myPlayer(world).pos.map((v, i) => v - race.at[i]) as [number, number, number];
			void together?.say({ t: 'at', at, has, done }).finally(() => (telling = false));
		},
		/** The end and the sounds of a race. Only what those at this computer take and bring makes one. */
		heard(e: GameEvent) {
			const ours = 'lane' in e && (e.lane === 0 || Boolean(world.race && forTwo(world.race)));
			if (e.t === 'pairOver') beside.won(e.lane);
			if (e.t === 'raceCount') {
				voice.say(`count.${e.left}`);
				if (e.left) sfx.tap();
				else sfx.go();
			}
			if (e.t === 'raceOver' && who) {
				const { kind, level, won } = e;
				void tell(who, { raced: { kind, level, won } });
			}
			if (e.t === 'raceOver' && e.kind === 'rally' && e.won) garage.keep(e.level);
			if (e.t === 'racePick' && ours) sfx.pop();
			if (e.t === 'racePlace' && ours) {
				if (world.race?.game.car) sfx.star();
				else sfx.plop();
			}
			if (e.t === 'raceTrick' && ours) sfx[e.trick]();
			if (e.t === 'raceBump' && e.by === 'jassu') sfx.bark(); // also when he plays with the robot
			if (e.t === 'raceBump' && ours) sfx.splash();
			if (e.t === 'robotSays' && /\.(race|boat|rally)(Won|Cheer)$/.test(e.line)) sfx.win();
		}
	};
}
