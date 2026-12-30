import type { RoadKind } from '#lib/shared/garage.ts';
import type { ObjectInstance, RaceKind, Rot, Size, Vec3 } from '#lib/shared/save.ts';
import { LETTERS } from '#lib/shared/learning.ts';
import { runTap } from './catalog/actions.ts';
import { defOf, isFixed } from './catalog/index.ts';
import { onField } from './aside.ts';
import { blocked, cellBox, fits, objectBox } from './collide.ts';
import { driveOver } from './drive/tricks.ts';
import { getIn, getOut, onFoot, rideable, ridersOf, wayTo } from './drive/seats.ts';
import { endFind, putThings, startFind, tapThing } from './find.ts';
import { join, pair, part } from './company.ts';
import { laneBox } from './course.ts';
import { letterBlock } from './letters.ts';
import { endRide } from './ride.ts';
import { grass } from './match/field.ts';
import { endMatch, leaveMatch, startKick, startMatch, stopKick } from './match/match.ts';
import { chooseAvatar } from './onboarding.ts';
import { mateOf, playerOf } from './players.ts';
import { opened } from './quest/hats.ts';
import { endQuest, leaveQuest, startQuest } from './quest/quest.ts';
import { startWash } from './quest/wash.ts';
import { playerIn } from './races/types.ts';
import { endRace, friendAt, raceWon, startRace, upToStep, type Against } from './race.ts';
import type { Point } from './races/types.ts';
import { assign, sendHome, stopRobots } from './robots/orders.ts';
import { startRow, type Card } from './robots/row.ts';
import type { Task } from './robots/validate.ts';
import { endTag, leaveTag, startChase, startTag, stopChase } from './tag/tag.ts';
import { locked } from './treasure.ts';
import { sledding, startSled, stopSled } from './voyage/sled.ts';
import { endVoyage, leaveVoyage, startVoyage } from './voyage/voyage.ts';
import { kept } from './voyage/ways.ts';
import { AIR, COLORS, blockAt, inBounds, isBlock, type Player, type World } from './world.ts';
import { hypot } from './hypot.ts';

// The game rules: is a command allowed, and what does it change? A rule checks everything first
// and only then writes through `Edit`, so a command that is not allowed changes nothing.
// A command is a value: the world may keep its arrays, so do not change them after applying it.

export type Command =
	| { t: 'placeBlock'; at: Vec3; block: number }
	| { t: 'removeBlock'; at: Vec3 }
	| {
			t: 'placeObject';
			def: string;
			at: Vec3;
			rot: Rot;
			size: Size;
			colors: number[];
			buildId?: string; // part of a robot build
	  }
	| {
			t: 'editObject';
			id: string;
			patch: Partial<Pick<ObjectInstance, 'at' | 'rot' | 'size' | 'colors'>>;
	  }
	| { t: 'removeObject'; id: string }
	| { t: 'tapObject'; id: string }
	| { t: 'sit'; id: string } // beside the one who drives. (`tapObject` takes the wheel, if it is free)
	| { t: 'getOut' }
	| { t: 'walkTo'; at: Vec3 }
	| { t: 'steer'; x: number; z: number; jump: boolean }
	| { t: 'assignTask'; robot: string; task: Task } // a job for a robot (sim/robots/)
	| { t: 'startRow'; robot: string; cards: Card[]; near: Vec3 } // cards for a robot to do in order (sim/robots/row.ts)
	| { t: 'stopRobots' } // ✋
	| { t: 'dropLetter'; letter: string; at: Vec3; color: number } // a letter the child knew (sim/letters.ts)
	| { t: 'chooseAvatar'; look: number; color: number }
	| ({ t: 'startRace'; kind: RaceKind; level: number } & Against) // 0..2, and again while one goes on
	| { t: 'friendAt'; at: Point; has: boolean; done: number } // the runner on the other computer
	| { t: 'raceWon'; lane: number } // against a friend
	| { t: 'leaveRace' }
	// The adventure with the animals in jam (quest/), which everybody on the island plays together:
	| { t: 'startQuest' }
	| { t: 'wash'; id?: string } // without an id: what is nearest
	| { t: 'leaveQuest' }
	| { t: 'wear'; hat: number } // a hat that the stars have opened
	// Football (match/), which everybody on the island plays:
	| { t: 'startMatch' }
	| { t: 'kick' } // runs to the ball and kicks it
	| { t: 'leaveMatch' }
	// Tag with jam (tag/), which everybody on the island plays:
	| { t: 'startTag'; pace: number } // how fast the robots run, in blocks a second
	| { t: 'chase'; id?: string } // runs after somebody clean, or after the nearest
	| { t: 'leaveTag' }
	// By ship to the second island (voyage/), with everybody:
	| { t: 'startVoyage' }
	| { t: 'leaveVoyage' }
	| { t: 'sled' } // up to the sledge there, and down the mountain
	// "Loe ja leia" with somebody on another computer (find.ts):
	| { t: 'startFind' }
	| { t: 'findThings'; defs: string[] } // to choose from. The one who reads has none
	| { t: 'findTap'; id: string }
	| { t: 'leaveFind' }
	| { t: 'pair'; face: Player['avatar'] | null } // a second one at the same computer (company.ts), or no more
	// From the server (server/turns.ts), about the player `by`:
	| { t: 'join'; look?: number; color?: number } // comes to the island, or comes back
	| { t: 'away'; away: boolean } // is silent, or busy with a race
	| { t: 'part' } // has gone
	| { t: 'bedtime' } // the session is over: the robots go home
	| { t: 'answer'; yes: boolean } // ✔ or ✖: may what I built be removed? (ask.ts)
	| { t: 'undo' }
	| { t: 'redo' };

export type Reason =
	| 'outOfBounds'
	| 'badBlock'
	| 'occupied'
	| 'noBlock'
	| 'unknownDef'
	| 'badObject'
	| 'doesNotFit'
	| 'unknownObject'
	| 'tooFar'
	| 'locked' // still in a treasure chest, or a hat that needs more stars
	| 'fixed' // part of the island
	| 'kept' // on the second island: a way to a secret place, or one of the places that stay as they are
	| 'badSteer'
	| 'badLetter'
	| 'badAvatar'
	| 'unknownPlayer'
	| 'unknownRobot'
	| 'unknownCap'
	| 'cannot' // the robot does not have that capability
	| 'notYet' // a capability that comes in a later task
	| 'badArgs'
	| 'unknownTemplate'
	| 'badParams' // a blueprint's parameters are out of range
	| 'noRoom'
	| 'tooBig' // over 2,000 blocks or 30 objects
	| 'nothingToHelp' // no build of the child's that this robot could help with
	| 'racing' // not while a race goes on
	| 'unknownRace'
	| 'finding' // not while "Loe ja leia" goes on
	| 'notFinding'
	| 'questing' // an adventure goes on already
	| 'noQuest'
	| 'playing' // not while football or tag goes on, or on the second island
	| 'notPlaying'
	| 'clean' // there is no jam on it
	| 'jammed' // first the jam has to come off the player itself
	| 'full' // both places in the car are taken
	| 'riding' // sits in a car, or somebody sits in it
	| 'notRiding'
	| 'notYours' // who began it is still there
	| 'asking' // another one's from today: they are asked first
	| 'notAsked'
	| 'nothingToUndo'
	| 'nothingToRedo';

/** Writes that remember what was there before (commands.ts). */
export interface Edit {
	block(at: Vec3, block: number): void;
	object(id: string, obj: ObjectInstance | null): void;
}

export type WorldCommand = Exclude<Command, { t: 'undo' | 'redo' | 'answer' }>;

/** Checks the command of the player `by` against the rules and, if it is allowed, carries it out. */
export function perform(world: World, cmd: WorldCommand, edit: Edit, by: string): Reason | null {
	const p = playerOf(world, by);
	switch (cmd.t) {
		case 'placeBlock': {
			if (!inBounds(cmd.at)) return 'outOfBounds';
			if (!isBlock(cmd.block)) return 'badBlock';
			if (kept(world, cellBox(cmd.at))) return 'kept';
			if (blocked(world, cellBox(cmd.at))) return 'occupied';
			edit.block(cmd.at, cmd.block);
			return null;
		}
		case 'removeBlock': {
			if (!inBounds(cmd.at)) return 'outOfBounds';
			if (blockAt(world, ...cmd.at) === AIR) return 'noBlock';
			if (kept(world, cellBox(cmd.at))) return 'kept';
			edit.block(cmd.at, AIR);
			return null;
		}
		case 'placeObject': {
			const { def, at, rot, size, colors, buildId } = cmd;
			const obj: ObjectInstance = { id: `o${world.nextId}`, defId: def, at, rot, size, colors };
			if (buildId) obj.buildId = buildId;
			if (defOf(def)?.hidden) return 'unknownDef';
			// A robot may build what is still in a chest: only the child's own catalogue waits for it.
			const reason = !buildId && locked(world, def) ? 'locked' : checkObject(world, obj, true);
			if (reason) return reason;
			world.nextId++;
			edit.object(obj.id, obj);
			return null;
		}
		case 'dropLetter': {
			if (!LETTERS.includes(cmd.letter)) return 'badLetter';
			const obj = letterBlock(`o${world.nextId}`, cmd.letter, cmd.at, cmd.color);
			const reason = checkObject(world, obj, true);
			if (reason) return reason;
			world.nextId++;
			edit.object(obj.id, obj);
			return null;
		}
		case 'editObject': {
			const old = world.objects.get(cmd.id);
			if (!old) return 'unknownObject';
			if (isFixed(old)) return 'fixed';
			const moves = Boolean(cmd.patch.at) || cmd.patch.rot !== undefined;
			if (moves && ridersOf(world, cmd.id).length) return 'riding';
			const { at = old.at, rot = old.rot, size = old.size, colors = old.colors } = cmd.patch;
			const obj = { ...old, at, rot, size, colors };
			const reason = checkObject(world, obj, moves);
			if (reason) return reason;
			edit.object(obj.id, obj);
			return null;
		}
		case 'removeObject': {
			const old = world.objects.get(cmd.id);
			if (!old) return 'unknownObject';
			if (isFixed(old)) return 'fixed';
			if (ridersOf(world, cmd.id).length) return 'riding';
			edit.object(cmd.id, null);
			return null;
		}
		case 'tapObject': {
			// What a tap does comes with the object's tap action (catalog/actions.ts).
			const obj = world.objects.get(cmd.id);
			const def = obj && defOf(obj.defId);
			if (!obj || !def) return 'unknownObject';
			if (sledding(p)) return 'riding';
			if (rideable(world, obj)) return getIn(world, p, obj, true);
			if (obj.defId === 'ramp' && p.seat?.wheel) {
				driveOver(world, p, obj);
				return null;
			}
			return runTap(world, p, obj, def) ? null : 'tooFar';
		}
		case 'sit': {
			const obj = world.objects.get(cmd.id);
			if (sledding(p)) return 'riding';
			return obj && rideable(world, obj) ? getIn(world, p, obj, false) : 'unknownObject';
		}
		case 'getOut':
			if (!p.seat) return 'notRiding';
			getOut(world, p);
			return null;
		case 'walkTo': {
			if (!inBounds(cmd.at)) return 'outOfBounds';
			if ((!p.seat?.wheel && !onFoot(world, p)) || sledding(p)) return 'riding';
			p.wash = null;
			stopKick(world, by);
			stopChase(world, by);
			stopSled(world, by);
			walkTo(world, p, cmd.at);
			return null;
		}
		case 'steer': {
			// Held keys or the stick. Not undoable, and no event: it is input, not a change.
			const { x, z, jump } = cmd;
			if (!Number.isFinite(x) || !Number.isFinite(z) || typeof jump !== 'boolean')
				return 'badSteer';
			const length = hypot(x, z) || 1;
			const scale = Math.min(1, length) / length;
			p.steer = { x: x * scale, z: z * scale, jump };
			return null;
		}
		case 'assignTask':
			// Not undoable itself: what the robot builds is (one entry per build).
			return assign(world, cmd.robot, cmd.task, 'child', by);
		case 'startRow':
			return startRow(world, cmd.robot, cmd.cards, cmd.near, by);
		case 'stopRobots':
			stopRobots(world, by);
			return null;
		case 'chooseAvatar':
			return chooseAvatar(world, by, cmd.look, cmd.color) ? null : 'badAvatar';
		case 'startRace':
			return startRace(world, by, cmd.kind, cmd.level, cmd);
		case 'friendAt':
			friendAt(world, cmd.at, cmd.has, cmd.done);
			return null;
		case 'raceWon':
			raceWon(world, cmd.lane);
			return null;
		case 'leaveRace':
			endRace(world);
			return null;
		case 'startQuest':
			return startQuest(world, by);
		case 'wash':
			return startWash(world, by, cmd.id);
		case 'leaveQuest':
			return leaveQuest(world, by);
		case 'wear':
			if (!opened(cmd.hat, world.album.stars)) return 'locked';
			p.hat = cmd.hat;
			return null;
		case 'startMatch':
			return startMatch(world, by);
		case 'kick':
			return startKick(world, by);
		case 'leaveMatch':
			return leaveMatch(world, by);
		case 'startTag':
			return startTag(world, by, cmd.pace);
		case 'chase':
			return startChase(world, by, cmd.id);
		case 'leaveTag':
			return leaveTag(world, by);
		case 'startVoyage':
			return startVoyage(world, by);
		case 'leaveVoyage':
			return leaveVoyage(world, by);
		case 'sled':
			return startSled(world, by);
		case 'startFind':
			return startFind(world, by);
		case 'findThings':
			return putThings(world, cmd.defs);
		case 'findTap':
			return tapThing(world, cmd.id);
		case 'leaveFind':
			endFind(world);
			return null;
		case 'join':
			join(world, by, cmd.look, cmd.color);
			return null;
		case 'pair':
			if (world.intro) return 'notYet';
			pair(world, by, cmd.face);
			return null;
		case 'away': {
			p.away = cmd.away;
			const mate = world.players.get(mateOf(by));
			if (mate) mate.away = cmd.away;
			return null;
		}
		case 'part':
			part(world, by);
			return null;
		case 'bedtime':
			endRace(world);
			endFind(world);
			endMatch(world);
			endTag(world);
			endVoyage(world);
			endQuest(world);
			sendHome(world);
			return null;
	}
}

/** Around what is in the way, to the spot or to the closest one that can be reached. */
export function walkTo(world: World, p: Player, at: Vec3) {
	endRide(p); // a tap to walk gets off, at the end of the ride
	const { race } = world;
	const field = onField(world);
	const lane = race?.sides.findIndex((_, i) => playerIn(world, race, i) === p) ?? 0;
	const within = race ? laneBox(race, lane) : field ? grass(field.at) : undefined;
	p.path = wayTo(world, p, at, within);
	if (race) p.path = upToStep(p, p.path);
	p.target = p.path.at(-1) ?? null;
}

/** `comes`: it was not there before. */
function checkObject(world: World, obj: ObjectInstance, comes: boolean): Reason | null {
	if (!inBounds(obj.at)) return 'outOfBounds';
	const def = defOf(obj.defId);
	if (!def) return 'unknownDef';
	const colorsOk =
		Array.isArray(obj.colors) &&
		obj.colors.length <= def.colorSlots &&
		obj.colors.every((c) => Number.isInteger(c) && c >= 0 && c < COLORS);
	if (![0, 1, 2, 3].includes(obj.rot) || !def.sizes.includes(obj.size) || !colorsOk)
		return 'badObject';
	if (comes && kept(world, objectBox(obj))) return 'kept';
	return fits(world, obj) ? null : 'doesNotFit';
}
