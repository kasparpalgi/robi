import { z } from 'zod';

// `data/settings.json`, parent only (doc/plan/05-data-models.md). Every field has a default, so a
// missing or older file still loads. Prices are USD per million tokens (list prices, 20 Dec 2026), so a
// new model is a setting, not a code change.

// Who answers: the Claude subscription signed in on the server (where there is none, the API key), the API
// key, or a server with OpenAI's API.
export const Provider = z.enum(['claude-code', 'anthropic', 'openai-compatible']);
export type Provider = z.infer<typeof Provider>;

const ModelRef = (model: string, inPerMTok: number, outPerMTok: number) =>
	z.object({
		provider: Provider.default('claude-code'),
		model: z.string().min(1).default(model),
		inPerMTok: z.number().min(0).default(inPerMTok),
		outPerMTok: z.number().min(0).default(outPerMTok),
		cachedPerMTok: z
			.number()
			.min(0)
			.default(inPerMTok / 10)
	});
export type ModelRef = z.infer<ReturnType<typeof ModelRef>>;

export const Settings = z.object({
	pinHash: z.string().nullable().default(null), // scrypt, set on the first visit to /vanem
	activeWorld: z.string().default('main'), // the world the game opens
	session: z
		.object({
			minutes: z.int().min(1).max(120).default(15),
			perDayMinutes: z.int().min(1).max(600).default(60),
			extraToday: z.int().min(0).max(600).default(0)
		})
		.prefault({}),
	usage: z
		.object({ date: z.string().default(''), seconds: z.number().min(0).default(0) })
		.prefault({}),
	ai: z
		.object({
			mode: z.enum(['off', 'with-parent', 'solo']).default('off'),
			planner: ModelRef('claude-sonnet-5-5', 2, 10).prefault({}),
			talker: ModelRef('claude-haiku-5-5', 0.1, 0.5).prefault({}),
			checker: ModelRef('claude-haiku-5-5', 0.1, 0.5).prefault({}),
			check: z.boolean().default(true), // the second opinion on every answer
			dailyCalls: z.int().min(0).default(60),
			monthlyBudgetUsd: z.number().min(0).default(5),
			spentThisMonthUsd: z.number().min(0).default(0),
			month: z.string().default(''), // YYYY-MM the spend belongs to
			calls: z
				.object({ date: z.string().default(''), count: z.int().min(0).default(0) })
				.prefault({}),
			hereUntil: z.number().default(0) // "with a parent nearby": the parent's "Olen siin" lasts till then (ms)
		})
		.prefault({}),
	voice: z
		.object({
			tts: z.boolean().default(true),
			stt: z.boolean().default(false),
			sttProvider: z.enum(['azure', 'openai', 'uthpc', 'none']).default('none')
		})
		.prefault({}),
	raceLevel: z.int().min(0).max(2).default(0), // the 🏆 races: ⭐, ⭐⭐ or ⭐⭐⭐ (sim/challenge.ts)
	reading: z.boolean().default(false), // learning to read: big capitals, and a word is spelled out under the mouse
	calmMode: z.boolean().default(false),
	quality: z.enum(['low', 'high']).default('high')
});
export type Settings = z.infer<typeof Settings>;

/** Seconds of play left now: the session, or what is left of today, whichever is less. */
export function secondsLeft(s: Settings, playedThisSession = 0) {
	const day = (s.session.perDayMinutes + s.session.extraToday) * 60 - s.usage.seconds;
	return Math.max(0, Math.min(s.session.minutes * 60 - playedThisSession, day));
}
