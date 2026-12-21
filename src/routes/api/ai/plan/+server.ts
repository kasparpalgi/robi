import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { activeWorldSummary, gateway } from '#lib/server/ai/index.ts';
import { RobotId } from '#lib/shared/save.ts';
import type { RequestHandler } from './$types';

const Body = z.object({ text: z.string().min(1).max(1000), robot: RobotId.default('kopp') });

/** The child's wish → a plan, an offline plan or a fixed line (gateway.ts). Never an error for the game to show. */
export const POST: RequestHandler = async ({ request }) => {
	const body = Body.safeParse(await request.json().catch(() => null));
	if (!body.success) error(400, 'text and robot');
	const { text, robot } = body.data;
	return json(await gateway.plan(text, robot, await activeWorldSummary(robot)));
};
