import type { Job } from '#lib/shared/save.ts';
import type { Robot, World } from '../world.ts';

// What makes a robot speak. A line is a voice id from the bank, with or without the robot's name.

const CHAT_GAP = 60 * 20; // ticks: a minute between lines nobody asked for

export const say = (world: World, robot: Robot, line: string) =>
	world.events.push({
		t: 'robotSays',
		robot: robot.id,
		line: line.includes('.') ? line : `${robot.id}.${line}`
	});

/** Something a robot says to itself: at most one a minute for all of them, and never in calm mode. */
export function chat(world: World, robot: Robot, line: string) {
	if (world.calm || world.time - world.chatAt < CHAT_GAP) return;
	world.chatAt = world.time;
	say(world, robot, line);
}

/** A line about a job: said aloud when the child asked for the job, else only as chat. */
export const tell = (world: World, robot: Robot, job: Job, line: string) =>
	(job.source === 'schedule' ? chat : say)(world, robot, line);
