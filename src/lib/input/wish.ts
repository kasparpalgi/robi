import type { PlanReply, TalkReply } from '#lib/server/ai/gateway.ts';
import type { Plan } from '#lib/shared/plan.ts';
import type { RobotId } from '#lib/shared/save.ts';
import { hearOrder, isWish, orderOf, wantsMore, type HeardOrder } from '#lib/sim/robots/hear.ts';

// The child's free words, spoken or typed by the parent → an order the robots know, a see-through build
// from an AI plan, or an answer (doc/plan/04-ai-agents.md › The planning flow). Nothing is built before ✔.

export interface WishUi {
	/** The robot thinks (gears over its head) until null. For a wish, Kopp sets off to where it will build. */
	think(robot: RobotId | null, wish?: boolean): void;
	/** A voice id or an AI line. `backup`: the recorded line for when the new one cannot be spoken. */
	say(line: string, who?: RobotId, backup?: string): void;
	/** An order in the command builder, for ✔. */
	show(order: HeardOrder): void;
	/** A plan's build, see-through, for ✔ or ✖. "smaller": only some of it fits. False: nothing does. */
	place(plan: Plan): boolean | 'smaller';
	fetch: typeof fetch;
}

const SLOW = 8_000; // ms: the robot says that it is still thinking
const LONG = 45_000; // and here it gives up

export function createWish({ think, say, show, place, fetch }: WishUi) {
	let remember = true; // a robot brings up an old build at most once a session

	async function post<T>(url: string, body: object): Promise<T> {
		const res = await fetch(url, {
			method: 'POST',
			body: JSON.stringify(body),
			headers: { 'content-type': 'application/json' },
			signal: AbortSignal.timeout(LONG)
		});
		if (!res.ok) throw new Error(`${url}: ${res.status}`);
		return res.json();
	}

	/** Shows what a plan makes, and says its line. */
	function offer(plan: Plan, line?: string) {
		const order = orderOf(plan);
		if (order) return show(order);
		if (!plan.build.parts.length && !plan.objects.length)
			return say(line ?? plan.say, plan.robot, `${plan.robot}.notThat`);
		const placed = place(plan);
		if (!placed) return say('kopp.noRoom');
		if (placed === 'smaller') return say('kopp.tooBig'); // "Kas teen väiksema?"
		say(line ?? plan.say, plan.robot, 'kopp.preview');
		if (plan.intent !== 'approximate') say('kopp.preview'); // an offer is a question already
	}

	/** Answers the child. The fixed line it returns is for when nobody understood: the caller says it. */
	async function ask(text: string, robot: RobotId = 'kopp'): Promise<string | null> {
		const order = hearOrder(text);
		if (order && !wantsMore(text, order)) return (show(order), null);
		const wish = isWish(text);
		think(robot, wish);
		const slow = setTimeout(() => say(`${robot}.stillThinking`), SLOW);
		try {
			if (!wish) {
				const answer = await post<TalkReply>('/api/ai/talk', { text, robot, remember });
				if ('offline' in answer) return answer.line;
				if ('blocked' in answer) return (say(answer.line), null);
				if ('say' in answer) {
					remember = false;
					return (say(answer.say, robot, `${robot}.notThat`), null);
				}
				think(robot, true); // it was a wish after all
			}
			const reply = await post<PlanReply>('/api/ai/plan', { text, robot });
			if ('blocked' in reply) return (say(reply.line), null);
			if (!reply.plan) return 'line' in reply && reply.line ? reply.line : `${robot}.aiOff`;
			return (offer(reply.plan, reply.line), null);
		} catch {
			return (say(`${robot}.failed`), null);
		} finally {
			clearTimeout(slow);
			think(null);
		}
	}

	return {
		ask,
		/** A robot has brought up an old build by itself, so the AI does not do it again this session. */
		recalled: () => void (remember = false)
	};
}

// The parent types a wish in the parent area (/vanem), and the game takes it from there when it opens.
const KEY = 'robi.wish';
export const leaveWish = (text: string, robot: RobotId) =>
	sessionStorage.setItem(KEY, JSON.stringify({ text, robot }));
export function takeWish(): { text: string; robot: RobotId } | null {
	const json = sessionStorage.getItem(KEY);
	sessionStorage.removeItem(KEY);
	return json && JSON.parse(json);
}
