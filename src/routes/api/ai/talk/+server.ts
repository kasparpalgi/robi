import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { activeWorldSummary, gateway } from '#lib/server/ai/index.ts';
import { RobotId } from '#lib/shared/save.ts';
import type { RequestHandler } from './$types';

const Body = z.object({
	text: z.string().min(1).max(1000),
	robot: RobotId.default('kopp'),
	remember: z.boolean().default(false) // the game lets a robot bring up an old build once a session
});

/** The child's free words → what the robot says, or a fixed line (gateway.ts). Never an error for the game to show. */
export const POST: RequestHandler = async ({ request }) => {
	const body = Body.safeParse(await request.json().catch(() => null));
	if (!body.success) error(400, 'text and robot');
	const { text, robot, remember } = body.data;
	const world = await activeWorldSummary(remember ? robot : undefined);
	return json(await gateway.talk(text, robot, world));
};
