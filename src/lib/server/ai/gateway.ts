import type { z } from 'zod';
import type { RobotId } from '#lib/shared/save.ts';
import type { ModelRef, Settings } from '#lib/shared/settings.ts';
import { MakerAnswer, REMEMBERS, type Said } from '#lib/shared/maker.ts';
import { Plan, Talk } from '#lib/shared/plan.ts';
import { offlineMatch } from '#lib/sim/robots/offlineMatch.ts';
import type { AiLog, AiLogEntry } from '../store/log.ts';
import { charge, refusal } from './budget.ts';
import { CHECKER_SYSTEM, Verdict, checkMessage } from './check.ts';
import { costOf } from './prices.ts';
import { MAKER_CHECKER_SYSTEM, MAKER_SYSTEM } from './prompts/maker.ts';
import { PLANNER_SYSTEM } from './prompts/system.ts';
import { TALKER_SYSTEM } from './prompts/talk.ts';
import { anthropicProvider } from './providers/anthropic.ts';
import { claudeCodeProvider, hasClaude } from './providers/claude-code.ts';
import { openAiCompatibleProvider } from './providers/openai-compatible.ts';
import { ProviderError, type LlmProvider, type Usage } from './providers/types.ts';
import { FINE_FOR_OLDER } from './blocklist.ts';
import { checkInput, hasContact, safeOutput } from './safety.ts';

// The AI gateway (doc/plan/04-ai-agents.md, 06-safety.md): input check → offline matcher → budget →
// provider → schema → output check → log → reply. The same for every provider. Anything that goes
// wrong ends in the offline matcher or a fixed line, never in an error the child sees.

export interface Env {
	ANTHROPIC_API_KEY?: string;
	OPENAI_BASE_URL?: string; // an OpenAI-compatible server: OpenAI, Ollama, UT HPC…
	OPENAI_API_KEY?: string;
}

export interface GatewayDeps {
	settings: { load(): Promise<Settings>; update(change: (s: Settings) => void): Promise<Settings> };
	log: Pick<AiLog, 'append'>;
	env: Env;
	provider?: (ref: ModelRef) => LlmProvider | null; // tests pass a recorded one
	now?: () => Date;
	offlineFirst?: boolean; // false only in the eval, to see the model's own plan for every wish
}

/** What `/api/ai/plan` answers. `line` is the voice id of a fixed line the robot says. */
export type PlanReply =
	| { plan: Plan; source: 'ai' | 'offline'; line?: string }
	| { offline: true; plan: Plan | null; line: string }
	| { blocked: true; line: string };

/** What `/api/ai/talk` answers. `wish`: the child asked for something to be made, so ask for a plan. */
export type TalkReply =
	| { say: string }
	| { wish: true }
	| { offline: true; line: string }
	| { blocked: true; line: string };

type Result<T> =
	{ ok: true; data: T } | { ok: false; why: 'off' | 'budget' | 'invalid' | 'output' };

const NONE: Usage = { input: 0, cachedInput: 0, output: 0 };

/** Who answers for a model. A machine without the `claude` command line uses the API key instead. */
export function defaultProvider(
	ref: ModelRef,
	env: Env,
	subscription = hasClaude()
): LlmProvider | null {
	if (ref.provider === 'openai-compatible')
		return env.OPENAI_BASE_URL
			? openAiCompatibleProvider(env.OPENAI_BASE_URL, env.OPENAI_API_KEY)
			: null;
	if (ref.provider === 'claude-code' && subscription) return claudeCodeProvider();
	return env.ANTHROPIC_API_KEY ? anthropicProvider(env.ANTHROPIC_API_KEY) : null;
}

export function createGateway({
	settings,
	log,
	env,
	provider,
	now = () => new Date(),
	offlineFirst = true
}: GatewayDeps) {
	const providerFor = provider ?? ((ref: ModelRef) => defaultProvider(ref, env));

	/** One model call, within the budget, logged with its cost whatever happens. */
	async function call<T>(o: {
		kind: AiLogEntry['kind'];
		model: (s: Settings) => ModelRef;
		system: string;
		user: string;
		schema: z.ZodType<T>;
		maxTokens: number;
		robot: RobotId;
		input: string;
		verify?: (data: T) => Promise<boolean>;
	}): Promise<Result<T>> {
		const s = await settings.load();
		const ref = o.model(s);
		const entry = { kind: o.kind, robot: o.robot, input: o.input, model: ref.model };
		const provider = providerFor(ref);
		// Nobody to ask: as if off.
		const no = provider ? refusal(s, now(), provider.id === 'claude-code') : 'off';
		if (no || !provider) {
			await log.append({ ...entry, blocked: no ?? 'off', usage: NONE, costUsd: 0, ms: 0 });
			return { ok: false, why: no ?? 'off' };
		}
		const start = performance.now();
		let reply: { data: unknown; usage: Usage } | { error: string; usage: Usage };
		try {
			reply = await provider.generate({
				model: ref.model,
				system: o.system,
				messages: [{ role: 'user', content: o.user }],
				schema: o.schema,
				maxTokens: o.maxTokens
			});
		} catch (e) {
			reply = {
				error: (e as Error).message,
				usage: (e instanceof ProviderError && e.usage) || NONE
			};
		}
		const costUsd = costOf({ ...ref, provider: provider.id }, reply.usage);
		await settings.update((x) => charge(x, costUsd, now()));
		const done = {
			...entry,
			usage: reply.usage,
			costUsd,
			ms: Math.round(performance.now() - start)
		};
		const parsed = 'data' in reply ? o.schema.safeParse(reply.data) : null;
		if (!parsed?.success) {
			await log.append({
				...done,
				blocked: 'invalid',
				output: 'data' in reply ? reply.data : reply.error
			});
			return { ok: false, why: 'invalid' };
		}
		const safe = !o.verify || (await o.verify(parsed.data));
		await log.append({
			...done,
			output: parsed.data,
			...(safe ? {} : { blocked: 'output' as const })
		});
		return safe ? { ok: true, data: parsed.data } : { ok: false, why: 'output' };
	}

	/** Layer 4: the blocklist, then (if the parent has it on) a small model's second opinion. */
	async function suitable(line: string, robot: RobotId, older = false) {
		if (!safeOutput(line, older ? FINE_FOR_OLDER : [])) return false;
		if (!(await settings.load()).ai.check) return true;
		const r = await call({
			kind: 'check',
			model: (s) => s.ai.checker,
			system: older ? MAKER_CHECKER_SYSTEM : CHECKER_SYSTEM,
			user: checkMessage(line),
			schema: Verdict,
			maxTokens: 300,
			robot,
			input: line
		});
		return r.ok && r.data.suitable;
	}

	/** The input check, with a blocked input logged. */
	async function heard(kind: 'plan' | 'talk', text: string, robot: RobotId) {
		const input = checkInput(text);
		const base = { kind, robot, input: input.text, usage: NONE, costUsd: 0, ms: 0 };
		if (input.blocked) await log.append({ ...base, model: '-', blocked: 'input' });
		return { ...input, base };
	}

	/** A plan for the child's wish to a robot. `world` is the short summary of the island (prompts/world.ts). */
	async function plan(text: string, robot: RobotId = 'kopp', world = ''): Promise<PlanReply> {
		const { base, ...input } = await heard('plan', text, robot);
		if (input.blocked) return { blocked: true, line: `${robot}.notThat` };
		const match = offlineMatch(input.text);
		if (match?.exact && offlineFirst) {
			await log.append({ ...base, model: 'offline', output: match.plan });
			return { plan: match.plan, source: 'offline', line: match.line };
		}
		const offline = (): PlanReply => ({
			offline: true,
			plan: match?.plan ?? null,
			line: match?.line ?? `${robot}.aiOff`
		});
		for (let attempt = 0; attempt < 2; attempt++) {
			const r = await call({
				kind: 'plan',
				model: (s) => s.ai.planner,
				system: PLANNER_SYSTEM,
				user: `${world}\n\nThe child says to ${robot}: ${input.text}`,
				schema: Plan,
				maxTokens: 4000,
				robot,
				input: input.text,
				verify: async (p) => safeOutput(p.build.name) && (await suitable(p.say, p.robot))
			});
			if (r.ok) return { plan: r.data, source: 'ai' };
			if (r.why === 'output') return { blocked: true, line: `${robot}.notThat` };
			if (r.why !== 'invalid') break; // off or over the budget
		}
		return offline();
	}

	/** A robot's own answer to the child's free words, in at most two sentences. */
	async function talk(text: string, robot: RobotId = 'kopp', world = ''): Promise<TalkReply> {
		const input = await heard('talk', text, robot);
		if (input.blocked) return { blocked: true, line: `${robot}.notThat` };
		for (let attempt = 0; attempt < 2; attempt++) {
			const r = await call({
				kind: 'talk',
				model: (s) => s.ai.talker,
				system: TALKER_SYSTEM[robot],
				user: `${world}\n\nThe child says: ${input.text}`,
				schema: Talk,
				maxTokens: 500,
				robot,
				input: input.text,
				verify: async (t) => t.wish || (await suitable(t.say, robot)) // of a wish, nothing is said
			});
			if (r.ok) return r.data.wish ? { wish: true } : { say: r.data.say };
			if (r.why === 'output') return { blocked: true, line: `${robot}.notThat` };
			if (r.why !== 'invalid') break;
		}
		return { offline: true, line: `${robot}.aiOff` };
	}

	/**
	 * Kopp's answer to the older child behind 🛠️, with a task for the programmers when there is one. Contact details are
	 * cut out, but the blocklist stops only what Kopp says, and less of it than for a six-year-old. `asked`: what is made already.
	 */
	async function maker(said: Said, asked = ''): Promise<MakerAnswer | { line: string }> {
		const lines = said.slice(-REMEMBERS).map(({ by, text }) => ({ by, ...checkInput(text) }));
		const input = lines.at(-1)?.text;
		if (!input) return { line: 'kopp.notUnderstood' };
		const talk = lines.map(({ by, text }) => `${by === 'child' ? 'He' : 'You'}: ${text}`);
		for (let attempt = 0; attempt < 2; attempt++) {
			const r = await call({
				kind: 'maker',
				model: (s) => s.ai.planner,
				system: MAKER_SYSTEM,
				user: `Tasks already asked for:\n${asked || '(none)'}\n\nThe talk so far:\n${talk.join('\n')}`,
				schema: MakerAnswer,
				maxTokens: 2000,
				robot: 'kopp',
				input,
				verify: async ({ say, task }) =>
					(!task || (safeOutput(task.title, FINE_FOR_OLDER) && !hasContact(task.what))) &&
					(await suitable(say.join(' '), 'kopp', true))
			});
			if (r.ok) return r.data;
			if (r.why === 'output') return { line: 'kopp.notThat' };
			if (r.why !== 'invalid') break;
		}
		return { line: 'kopp.aiOff' };
	}

	return { plan, talk, maker };
}
