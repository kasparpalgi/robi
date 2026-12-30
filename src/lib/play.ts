import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, syncView, view } from '#lib/game.svelte.ts';
import { letterId } from '#lib/i18n/letters.ts';
import { createDoorTool } from '#lib/input/doorTool.ts';
import { createFindTool } from '#lib/input/findTool.ts';
import { createHandsTool } from '#lib/input/handsTool.ts';
import { createKeys } from '#lib/input/keys.ts';
import { createLetterTool } from '#lib/input/letterTool.ts';
import { createMakerTool } from '#lib/input/makerTool.ts';
import { placeCommand } from '#lib/input/objects.ts';
import { createMatchTool } from '#lib/input/matchTool.ts';
import { createObjectTool } from '#lib/input/objectTool.ts';
import { createOrderTool } from '#lib/input/orderTool.ts';
import { createPointer } from '#lib/input/pointer.ts';
import { createQuestTool } from '#lib/input/questTool.ts';
import { createRaceTool } from '#lib/input/raceTool.ts';
import { createRideTool } from '#lib/input/rideTool.ts';
import { createRowTool } from '#lib/input/rowTool.ts';
import { steerCommand } from '#lib/input/steer.ts';
import { createPair, inPicture } from '#lib/pair.ts';
import { createTagTool } from '#lib/input/tagTool.ts';
import { createTaps } from '#lib/input/taps.ts';
import { touch } from '#lib/input/touch.ts';
import { createVoyageTool, tellKept } from '#lib/input/voyageTool.ts';
import { createWish, takeWish } from '#lib/input/wish.ts';
import { createWriteTool } from '#lib/input/writeTool.ts';
import { sendAnswer } from '#lib/learning-client.ts';
import { act, myMate, myPlayer } from '#lib/me.ts';
import { createMarks } from '#lib/render/marks.ts';
import { createRenderer } from '#lib/render/scene.ts';
import { renderThumbnails } from '#lib/render/thumbnails.ts';
import type { OpenIsland } from '#lib/open-island.ts';
import { ALL_LETTERS } from '#lib/shared/find.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { known } from '#lib/shared/writing.ts';
import { defOf } from '#lib/sim/catalog/index.ts';
import { createDiary } from '#lib/sim/diary.ts';
import { letterOf } from '#lib/sim/letters.ts';
import { flatSpot } from '#lib/sim/spots.ts';
import { step } from '#lib/sim/tick.ts';
import { drainEvents, type World } from '#lib/sim/world.ts';
import { exposeRobi } from '#lib/testHooks.ts';
import type { Together } from '#lib/together.ts';

export type Game = ReturnType<typeof startGame>;

/** The running game: the frame loop, and the tools that the pointer and the buttons use. */
export function startGame(
	canvas: HTMLCanvasElement,
	world: World,
	params: URLSearchParams,
	open?: Pick<OpenIsland, 'saver' | 'island'>,
	together?: Together,
	who?: string // the child whose letters and stars these are. None: nothing is written down
) {
	const { saver, island } = open ?? {};
	const off = () => Boolean(view.writing || view.making || view.hands);
	const keys = createKeys(off, () => view.pair);
	const pair = createPair(world, keys, off);
	const diary = createDiary();
	const tapped: string[] = []; // for the end-to-end tests
	let steering = false;
	const TURN = 300; // WASD or the right stick: as many pixels of dragging a second
	const renderer = createRenderer(canvas, world, (dt) => {
		// Held keys and the stick, once a frame; a quiet frame after they let go stops the avatar.
		const forward = renderer.camera.forward();
		const { mine, look } = pair.frame(dt, forward);
		const held = steerCommand(mine, touch, forward);
		const cmd = inPicture(world, held, myPlayer(world), myMate(world));
		const active = cmd.x !== 0 || cmd.z !== 0 || cmd.jump;
		if (active || steering) act(world, cmd);
		steering = active;
		if (look.x || look.y) renderer.camera.orbit(-look.x * TURN * dt, -look.y * TURN * dt);
		if (island) island.frame(dt);
		else step(world, dt);
		const events = drainEvents(world);
		renderer.changed(events);
		diary.saw(events);
		for (const e of events) {
			if (e.t === 'robotSays') {
				voice.say(e.line);
				if (e.line.includes('.mem')) wishes.recalled();
			}
			if (e.t === 'buildRow') sfx.plop();
			race.heard(e);
			quest.heard(e);
			match.heard(e);
			tag.heard(e);
			ride.heard(e);
			voyage.heard(e);
			if (e.t !== 'objectTapped') continue;
			sfx.tap();
			tapped.push(e.id);
			const letter = letterOf(world.objects.get(e.id));
			if (letter) voice.say(letterId(letter));
		}
		tool.frame();
		orders.frame();
		rows.frame();
		race.frame(dt);
		find.frame(dt);
		hands.frame(dt);
		quest.frame();
		ride.frame();
		letters.frame(dt);
		writing.frame(dt);
		syncView(world);
		return active;
	});
	const tool = createObjectTool(world, renderer);
	const orders = createOrderTool(world, renderer);
	const rows = createRowTool(world, orders.ahead);
	/** The letters this player reads. A child who is not learning them knows them all, and only somebody else is a grown-up. */
	const reads = () => (view.learning ? known(view.learning).join('') : who ? ALL_LETTERS : null);
	const deselect = () => tool.select(null);
	const hands = createHandsTool(world, deselect, together);
	const race = createRaceTool(world, deselect, together, who, reads, hands.robot);
	const find = createFindTool(world, deselect, together);
	const quest = createQuestTool(world, renderer.jump);
	const match = createMatchTool(world, deselect);
	const tag = createTagTool(world, deselect, who);
	const ride = createRideTool(world, renderer, tool.select);
	const voyage = createVoyageTool(world, renderer, tool);
	const door = createDoorTool(world, together);
	together?.listen((msg) => (race.hear(msg), find.hear(msg), hands.hear(msg), door.hear(msg)));
	const reading = {
		say: (id: string) => voice.say(id),
		saying: (id: string) => voice.saying(id),
		send: who ? sendAnswer(who) : () => {}
	};
	/** Free ground ahead and to the right of the avatar, where it does not hide what lands. */
	const spot = (w = 1, d = 1) => {
		const [x, y, z] = myPlayer(world).pos;
		const [fx, fz] = renderer.camera.forward();
		const near = [x + fx * 2 - fz * 2, y, z + fz * 2 + fx * 2].map(Math.floor) as Vec3;
		return flatSpot(world, w, d, near);
	};
	const landed = (at: Vec3) => (renderer.puff(at), sfx.plop());
	const writing = createWriteTool({
		...reading,
		show: orders.show,
		land(id) {
			const def = defOf(id)!;
			const at = spot(def.footprint[0], def.footprint[2]);
			if (at) act(world, placeCommand(def, at), ({ ok }) => ok && landed(at));
			return at !== null;
		}
	});
	const letters = createLetterTool(world, {
		...reading,
		askWord: writing.ask,
		spot,
		screenAt: ([x, y, z]) => renderer.screenAt([x + 0.5, y + 0.5, z + 0.5]),
		landed
	});
	const wishes = createWish({
		think: orders.thinking,
		say: (line, who, backup) => voice.say(line, who, true, backup),
		show: orders.show,
		place: orders.place,
		fetch: (...args) => fetch(...args)
	});
	const making = createMakerTool({
		who: who ?? '',
		say(...lines) {
			voice.hush();
			for (const line of lines) voice.say(line);
		},
		fetch: (...args) => fetch(...args)
	});
	const stopPointer = createPointer(
		canvas,
		createTaps(world, renderer, tool, orders, diary, find, quest, match, tag, ride, voyage)
	);
	if (params.has('test')) exposeRobi(world, renderer, tool, wishes, letters, tapped, saver);
	const where = createMarks(world, renderer); // where the intro's pointing hand goes
	renderer.start();

	/** The AI rests: the robot says so, and 💡 shows what the robots can do without it. */
	const notNow = (line: string) => {
		voice.say(line, 'kopp', true);
		orders.think();
	};
	const typed = view.ai && !world.intro && takeWish(); // a wish from the parent area
	if (typed) void wishes.ask(typed.text, typed.robot).then((line) => line && notNow(line));
	setTimeout(() => (view.thumbs = renderThumbnails(myPlayer(world).avatar)), 0); // a picture of each object for the catalogue

	return {
		renderer,
		orders,
		rows,
		wishes,
		race,
		find,
		hands,
		quest,
		match,
		tag,
		ride,
		voyage,
		door,
		pair,
		letters,
		writing,
		making,
		where,
		save: async () => saver?.flush(),
		press: tool.press,
		undo() {
			act(world, { t: 'undo' }, (result) => (result.ok ? sfx.rewind() : tellKept(result)));
		},
		stopRobots: () => void act(world, { t: 'stopRobots' }),
		answer: (yes: boolean) => void act(world, { t: 'answer', yes }),
		/** Time is up: the buttons go, the robots go home, and then the pictures of today. */
		async goodnight(): Promise<string[]> {
			view.ending = true;
			find.leave();
			hands.leave();
			closePanels();
			tool.select(null);
			// Others may play on: the robots go home when the last one leaves.
			if (!island?.shared()) act(world, { t: 'bedtime' });
			for (let i = 0; i < 30 && !island?.shared() && world.robots.some((r) => r.queue.length); i++)
				await new Promise((r) => setTimeout(r, 500));
			return renderer.photos(diary.today(world));
		},
		stop() {
			stopPointer();
			view.pair = view.pairHelp = false;
			keys.dispose();
			renderer.dispose();
		}
	};
}
