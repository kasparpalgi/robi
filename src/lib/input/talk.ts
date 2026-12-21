import type { RobotId } from '#lib/shared/save.ts';
import type { PlanReply } from '#lib/server/ai/gateway.ts';
import { hearOrder, orderOf, type HeardOrder } from '#lib/sim/robots/hear.ts';

// From the child's recording to an order: speech recognition, then the known words, then the AI (when the
// parent has it on). The order is only shown; the ✔ of the command builder starts it. After two misses
// in a row the picture builder opens instead.

export interface Talk {
	show(order: HeardOrder): void; // read it back
	say(line: string, who?: RobotId): void;
	pictures(): void; // open the builder with nothing chosen
	fetch: typeof fetch;
}

export function createTalk({ show, say, pictures, fetch }: Talk) {
	let misses = 0;

	async function ask<T>(url: string, body: BodyInit, type: string): Promise<T> {
		const signal = AbortSignal.timeout(30_000);
		const res = await fetch(url, {
			method: 'POST',
			body,
			headers: { 'content-type': type },
			signal
		});
		if (!res.ok) throw new Error(`${url}: ${res.status}`);
		return res.json();
	}

	function miss(line: string) {
		if (++misses < 2) return say(line);
		misses = 0;
		say('kopp.usePictures');
		pictures();
	}

	function got(order: HeardOrder) {
		misses = 0;
		show(order);
	}

	return async function heard(wav: Blob | null) {
		if (!wav) return say('kopp.holdToTalk');
		try {
			const { text } = await ask<{ text: string }>('/api/stt', wav, 'audio/wav');
			if (!text) return miss('kopp.notUnderstood');
			const order = hearOrder(text);
			if (order) return got(order);
			const json = JSON.stringify({ text });
			const reply = await ask<PlanReply>('/api/ai/plan', json, 'application/json');
			if ('blocked' in reply) return say(reply.line);
			const planned = reply.plan && orderOf(reply.plan);
			if (planned) return got(planned);
			if (reply.plan?.intent === 'talk') return say(reply.plan.say, reply.plan.robot);
			miss('kopp.notUnderstood');
		} catch {
			miss('kopp.failed');
		}
	};
}
