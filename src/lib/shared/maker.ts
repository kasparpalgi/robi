import { z } from 'zod';
import { SAY_MAX } from './plan.ts';

// 🛠️: an older child talks with Kopp about the game itself, and Kopp can write a task for the programmers
// (server/maker.ts). These are the shapes that the page, the server and the model share.

/** What the model answers. Each line of `say` is one recording. `task`: a change to the game, or null for talk only. */
export const MakerAnswer = z.object({
	say: z.array(z.string().min(1).max(SAY_MAX)).min(1).max(3),
	task: z
		.object({ title: z.string().min(3).max(60), what: z.string().min(20).max(3000) })
		.nullable()
});
export type MakerAnswer = z.infer<typeof MakerAnswer>;
export type Task = NonNullable<MakerAnswer['task']>;

/** What has been said, the child's last words at the end. */
export const Said = z.array(
	z.object({ by: z.enum(['child', 'kopp']), text: z.string().min(1).max(1000) })
);
export type Said = z.infer<typeof Said>;
export const REMEMBERS = 8; // lines of the talk that go to the model

/** What `POST /api/maker` answers. `offer`: a task that waits for ✔. `line`: a line of the bank instead. */
export type MakerReply =
	{ say: string[]; offer: { id: string; title: string } | null } | { line: string };

/** A wish that has gone to work: `waiting` until it is made, `blocked` when a grown-up has to help. */
export interface Asked {
	title: string;
	state: 'waiting' | 'done' | 'blocked';
}
