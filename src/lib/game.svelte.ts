import type { Robot } from '#lib/i18n/bank.ts';
import type { Garage, RoadKind } from '#lib/shared/garage.ts';
import type { Hand } from '#lib/shared/hands.ts';
import type { Learning, Question } from '#lib/shared/learning.ts';
import type { Asked, Said } from '#lib/shared/maker.ts';
import type { Slip } from '#lib/shared/slip.ts';
import type { Writing } from '#lib/shared/writing.ts';
import type { Door, Game, Knock, Runner } from '#lib/shared/together.ts';
import { me, myPlayer } from '#lib/me.ts';
import {
	P1,
	type FriendKind,
	type RaceKind,
	type RobotId,
	type Rot,
	type Vec3
} from '#lib/shared/save.ts';
import { pausedBy } from '#lib/sim/aside.ts';
import type { Category } from '#lib/sim/catalog/index.ts';
import { isRobot, type Side } from '#lib/sim/match/team.ts';
import { introScreen, type Control } from '#lib/sim/onboarding.ts';
import { stillLeads } from '#lib/sim/players.ts';
import { mayLeave } from '#lib/sim/quest/quest.ts';
import { goalOf, type Race } from '#lib/sim/race.ts';
import { colorOf } from '#lib/sim/course.ts';
import { forTwo, playerIn, rideOf } from '#lib/sim/races/types.ts';
import { toHelp } from '#lib/sim/robots/help.ts';
import type { Idea } from '#lib/sim/robots/ideas.ts';
import type { JobWord } from '#lib/sim/robots/menu.ts';
import { clockOf } from '#lib/sim/tick.ts';
import type { Card, Condition } from '#lib/sim/robots/row.ts';
import { ROBOT_IDS } from '#lib/sim/robots/walk.ts';
import { letterOf } from '#lib/sim/letters.ts';
import { stillHidden } from '#lib/sim/treasure.ts';
import { blockAt, type Player, type World } from '#lib/sim/world.ts';

// The few values the HUD shows, as $state copies. Never the world itself: the simulation runs
// outside Svelte, 20 times a second (doc/plan/03-architecture.md › The shape of it).

type Avatar = Player['avatar'];
type Params = Record<string, unknown>; // of a blueprint: an idea may ask for a longer bridge
export type Shown = Game | 'quest' | 'match' | 'tag' | 'voyage'; // what the 🏆 card has
export const WISH = 'wish';
export type Tool = 'walk' | 'build' | 'erase' | 'object';

export const view = $state({
	tool: 'walk' as Tool,
	look: false, // 👀: a mouse drag turns the camera. Off: the mouse only taps
	color: 0, // colour index 0..11
	material: 0, // 0..3: wood, stone, glass, candy
	menu: false, // the build palette is open
	catalog: false, // the picture catalogue is open
	category: 'loodus' as Category, // its open tab
	// The command builder: what is chosen so far, and where the job is (null: in front of the avatar).
	order: null as {
		robot: RobotId | null;
		job: JobWord | null;
		thing: string | null;
		near: Vec3 | null;
		params: Params;
		count?: number; // how many to plant
	} | null,
	// 🃏, the row of cards being laid (input/rowTool.ts): a condition waits for the next card, and `picked` is the card in hand.
	row: null as {
		robot: RobotId;
		cards: Card[];
		when: Condition | null;
		picked: number | null;
	} | null,
	running: null as { robot: RobotId; cards: Card[]; at: number } | null, // the row a robot is doing
	helpers: [] as RobotId[], // the robots that can help with a build right now
	wish: null as RobotId | null, // ✨: the robot that waits to hear a wish
	thinking: null as RobotId | null, // the robot that waits for the AI's answer
	placing: null as { thing: string; params: Params; cell: Vec3; rot: Rot; ok: boolean } | null, // the build waiting for its spot. `thing` is WISH for an AI plan
	ideas: null as Idea[] | null, // the cards behind 💡
	defId: null as string | null, // the object the next tap on the ground places (tool 'object')
	selected: null as string | null, // the object with the ring of buttons around it
	moving: false, // the next tap on the ground moves the selected object there
	ring: null as { x: number; y: number } | null, // where the selected object is on the screen
	resizable: false, // the selected object has more than one size
	shake: 0, // counts refusals, so the ring can shake
	saving: false, // the world is being saved to the server
	speech: null as { who: Robot; text: string; icons: string } | null, // what a robot is saying
	locked: [] as string[], // objects still in a treasure chest
	thumbs: {} as Record<string, string>, // a picture of each object, once drawn
	clock: { day: 1, minute: 8 * 60 }, // whole game minutes
	intro: null as ReturnType<typeof introScreen> | null, // the step of the first five minutes, while they last
	raceLevel: 0, // how hard the races are: the parent chooses it at /vanem
	challenge: null as { kind: Shown; won: Record<RaceKind | 'tag', number> } | null, // the 🏆 card: the race (or "Loe ja leia", football, tag, the adventure or the second island) it is about, and the stars won
	// The garage before the rally (input/garageTool.ts): what is chosen, the stars won in the races, and the roads with a best run.
	garage: null as (Omit<Garage, 'best'> & { stars: number; runs: RoadKind[] }) | null,
	race: null as ReturnType<typeof raceScreen> | null, // the race, and after it how it ended until the child goes on
	// "Loe ja leia" (input/findTool.ts), and after it what was found, until the child goes on.
	find: null as {
		two: [Avatar, Avatar]; // this player and the friend
		n: number; // words found
		word: string | null; // only for the one who reads
		help: { id: string; letter: string } | null; // the first letter, over the right thing
		cheer: boolean;
		over: string[] | null; // the things, for the picture
	} | null,
	// Rock, paper, scissors (input/handsTool.ts), until the child goes on.
	hands: null as {
		two: [Avatar, Avatar | null]; // this player, and the friend. Null: Piilu
		step: 'choose' | 'wait' | 'count' | 'show' | 'over';
		beat: number; // of the count: 0..2
		n: number; // throws so far
		hands: [Hand | null, Hand | null]; // the other one's only when both are shown
		wins: [number, number];
	} | null,
	match: null as ReturnType<typeof matchScreen>, // football (input/matchTool.ts)
	tag: null as ReturnType<typeof tagScreen>, // tag with jam (input/tagTool.ts)
	voyage: null as ReturnType<typeof voyageScreen>, // the second island (input/voyageTool.ts)
	// The adventure (input/questTool.ts), what it has brought to the island so far, and at its end what is new.
	quest: null as ReturnType<typeof questScreen>,
	album: { friends: [] as FriendKind[], stars: 0, hat: 0 },
	prize: null as { friends: FriendKind[]; hats: number[] } | null,
	hats: false, // the hats are open
	riding: false, // in a car or a boat: 🚪 is there (input/rideTool.ts)
	pair: false, // two play at this computer (lib/pair.ts)
	pairHelp: false, // and their keys are shown
	visitor: false, // a guest's page: here one can look and race (lib/together.ts)
	door: 'shut' as Door, // and play on the child's island, when it is 'in' (input/doorTool.ts)
	knock: null as Knock | null, // a guest asks to come in
	others: 0, // how many other computers have the game open
	rival: 'robot' as 'robot' | 'mate' | 'friend', // who the 🏆 card is against: `mate` is the one beside me
	stars: 0, // how hard this player has it against a friend, or both against each other
	// "May I take this away?": the other player's face and the thing. `mine`: this player is the one who asked.
	ask: null as ReturnType<typeof askScreen>,
	waiting: null as Game | null, // a friend has been asked to this
	invite: null as { kind: Game; runner: Runner } | null, // a friend asks
	ai: false, // the parent has turned the AI on: the ✨ card is there
	reading: false, // the parent has turned reading on: big capitals, and words spelled out (ui/Reader.svelte)
	learning: null as Learning | null, // what the child has learnt to read. Null: no letters are asked
	// "Kus on see täht?": the question, what was tapped, and where the letter flies. `slip`: Piilu has got it wrong in a word.
	letter: null as
		(Question & { slip?: Slip; picked: string | null; fly: [number, number] | null }) | null,
	writing: null as Writing | null, // ⌨️, or a word that Kopp asks for: the keys write now, and nobody walks
	maker: false, // this child may ask for changes to the game itself: 🛠️ is there
	// The 🛠️ card (input/makerTool.ts): the talk with Kopp, the task that waits for ✔, and what has been asked for before.
	making: null as {
		said: Said;
		offer: { id: string; title: string } | null;
		asked: Asked[];
		busy: boolean;
	} | null,
	mic: false, // the parent has turned 🎤 on, and this browser can record
	hearing: false, // 🎤 is on right now
	ending: false // the session is over: the robots go home, and the buttons are gone
});

/** Football, tag or the second island: it is laid over the island for everybody (sim/laid.ts), and the island waits. */
export const islandWaits = () => Boolean(view.match || view.tag || view.voyage);

/** On the second island one builds with one's own hands: the robots, ✋ and 🏆 are for home. */
const ASHORE = new Set<Control | 'race'>(['catalog', 'build', 'undo', 'look']);

/** Is a control on screen? The intro shows them one at a time (sim/onboarding.ts). */
export const shown = (control: Control | 'race') =>
	!view.ending &&
	!view.race &&
	!view.hands &&
	!view.match &&
	!view.tag &&
	(!view.voyage || (view.voyage.step === 'here' && ASHORE.has(control))) &&
	(view.visitor || view.find
		? control === 'look' || (control === 'race' && !view.find)
		: !view.intro || (control !== 'race' && view.intro.unlocked.includes(control)));

/** Back to the world: every panel shut, nothing in hand. Each panel starts from here. */
export function closePanels() {
	view.menu = view.catalog = view.hats = false;
	view.order =
		view.placing =
		view.ideas =
		view.wish =
		view.challenge =
		view.garage =
		view.race =
		view.find =
		view.hands =
			null;
	view.letter = view.writing = view.row = view.making = view.prize = null;
	view.tool = 'walk';
	view.defId = null;
}

/** Nothing is open and nothing is in hand. */
export const nothingOpen = () => !view.selected && onlyRing();

/** So too, but there may be the ring of buttons round an object. A tap on the ground closes that and walks. */
export const onlyRing = () =>
	!view.moving &&
	view.tool === 'walk' &&
	!(view.menu || view.catalog || view.order || view.placing || view.ideas || view.wish) &&
	!(
		view.race ||
		view.find ||
		view.hands ||
		islandWaits() ||
		view.ending ||
		view.hearing ||
		view.thinking ||
		view.row
	) &&
	!(view.waiting || view.invite || view.challenge || view.garage) &&
	!(view.knock || view.door === 'asked') &&
	!(view.letter || view.writing || view.making || view.prize || view.hats);

/** What the screen needs to know about a race. */
const raceScreen = (world: World, race: Race) => {
	const { kind, game, step, wait, level, sides, winner, at } = race;
	const two = forTwo(race);
	const face = ({ look, color }: Avatar) => ({ look, color });
	const mate = two ? playerIn(world, race, 1)!.avatar : null;
	const other = race.friend ?? mate;
	return {
		kind,
		step,
		left: step === 'count' ? 3 - Math.floor(wait / 20) : 0,
		level,
		goals: sides.map((s) => s.goal),
		friend: other && face(other), // who runs in lane 1, when it is not a robot
		champion: two && winner !== null ? face(playerIn(world, race, winner)!.avatar) : null, // of the two at this computer
		close: (two || !rideOf(game)) && goalOf(race, 0)[2] > at[2] + game.depth / 2, // what the child goes to is at the near end (a camera that rides along turns)
		done: sides.map((s) => s.done),
		colors: sides.map((_, lane) => colorOf(race, lane)),
		horn: Boolean(game.car),
		won: winner === 0 || (two && winner !== null)
	};
};

/** What the screen needs to know about the adventure. */
const questScreen = (world: World) => {
	const { quest } = world;
	if (!quest || pausedBy(world)) return null;
	const { step, animals, stars, king } = quest;
	const { jam, wash } = myPlayer(world);
	return {
		step,
		animals: animals.map(({ kind, jam }) => ({ kind: kind as FriendKind, clean: !jam })),
		stars: stars.map((s) => s.got).sort((a, b) => Number(b) - Number(a)),
		king: king && Math.ceil((king.jam / king.most) * 20) / 20, // how much of his jam is left
		jammed: jam > 0,
		washes: wash !== null,
		mine: mayLeave(world, me) // this player may stop it
	};
};

/** What the screen needs to know about football. Null for a page whose player does not play. */
const matchScreen = (world: World) => {
	const { match } = world;
	const mine = match?.mates.find((m) => m.id === me);
	if (!match || !mine) return null;
	const { step, wait, goals, mates, by } = match;
	const faces = (side: Side) =>
		mates
			.filter((m) => m.side === side)
			.map(({ id }) => ({ id, avatar: isRobot(id) ? null : { ...world.players.get(id)!.avatar } }));
	return {
		step,
		left: step === 'count' ? 3 - Math.floor(wait / 20) : 0,
		goals: [...goals],
		sides: [faces(0), faces(1)],
		runs: mine.runs,
		mine: stillLeads(world, by, me) // this player may stop it
	};
};

/** What the screen needs to know about tag. Null for a page whose player does not play. */
const tagScreen = (world: World) => {
	const { tag } = world;
	const mine = tag?.mates.find((m) => m.id === me);
	if (!tag || !mine) return null;
	const { step, wait, mates, by } = tag;
	return {
		step,
		left: step === 'count' ? 3 - Math.floor(wait / 20) : 0,
		mates: mates.map(({ id, jam }) => ({
			id,
			jam,
			avatar: isRobot(id) ? null : { ...world.players.get(id)!.avatar }
		})),
		jam: mine.jam,
		runs: mine.after !== null,
		mine: stillLeads(world, by, me) // this player may stop it
	};
};

/** What the screen needs to know about the second island. */
const voyageScreen = (world: World) => {
	const { voyage } = world;
	if (!voyage) return null;
	return {
		step: voyage.step,
		found: [...voyage.found],
		stars: voyage.stars.map((s) => s.got).sort((a, b) => Number(b) - Number(a)),
		mine: stillLeads(world, voyage.by, me) // this player may sail home
	};
};

/** The question that this page's player has asked, or is being asked. */
const askScreen = (world: World) => {
	const { ask } = world;
	if (!ask || (ask.from !== me && ask.to !== me)) return null;
	const mine = ask.from === me;
	const other = world.players.get(mine ? ask.to : ask.from);
	if (!other) return null;
	const { cmd } = ask;
	const obj = cmd.t === 'removeObject' ? world.objects.get(cmd.id) : undefined;
	return {
		mine,
		...other.avatar,
		def: obj?.defId ?? null,
		letter: letterOf(obj),
		block: cmd.t === 'removeBlock' ? blockAt(world, ...cmd.at) : 0
	};
};

/** Runs every frame. Copies only when a value changes, so Svelte has little to do. */
export function syncView(world: World) {
	const { day, minute } = clockOf(world.time);
	const m = Math.floor(minute);
	const locked = stillHidden(world);
	if (locked.join() !== view.locked.join()) view.locked = locked;
	if (m !== view.clock.minute || day !== view.clock.day) view.clock = { day, minute: m };
	const helpers = ROBOT_IDS.filter((id) => toHelp(world, id));
	if (helpers.join() !== view.helpers.join()) view.helpers = helpers;
	const race = world.race && raceScreen(world, world.race);
	if (race ? JSON.stringify(race) !== JSON.stringify(view.race) : view.race?.step !== 'over')
		view.race = race;
	const quest = questScreen(world);
	if (JSON.stringify(quest) !== JSON.stringify(view.quest)) view.quest = quest;
	const match = matchScreen(world);
	if (JSON.stringify(match) !== JSON.stringify(view.match)) view.match = match;
	const tag = tagScreen(world);
	if (JSON.stringify(tag) !== JSON.stringify(view.tag)) view.tag = tag;
	const voyage = voyageScreen(world);
	if (JSON.stringify(voyage) !== JSON.stringify(view.voyage)) view.voyage = voyage;
	const album = {
		friends: world.album.friends,
		stars: world.album.stars,
		hat: myPlayer(world).hat
	};
	if (JSON.stringify(album) !== JSON.stringify(view.album)) view.album = structuredClone(album);
	const ask = askScreen(world);
	if (JSON.stringify(ask) !== JSON.stringify(view.ask)) view.ask = ask;
	view.riding = Boolean(myPlayer(world).seat);
	const { row } = world;
	const running = row && { robot: row.robot, cards: row.cards, at: row.at };
	if (JSON.stringify(running) !== JSON.stringify(view.running)) view.running = running;
	const step = (me === P1 && world.intro?.step) || null; // the five minutes are the first player's
	if (step !== (view.intro?.step ?? null)) view.intro = step ? introScreen(step) : null;
}
