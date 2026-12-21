import { z } from 'zod';

// `data/settings.json`, parent only (doc/plan/05-data-models.md). Every field has a default, so a
// missing or older file still loads. The AI fields are stored but unused until task 014.

const ModelRef = (model: string) =>
	z.object({
		provider: z.enum(['anthropic', 'openai-compatible']).default('anthropic'),
		model: z.string().default(model),
		inPerMTok: z.number().min(0).default(0),
		outPerMTok: z.number().min(0).default(0),
		cachedPerMTok: z.number().min(0).default(0)
	});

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
			planner: ModelRef('claude-sonnet-5-5').prefault({}),
			talker: ModelRef('claude-haiku-5-5').prefault({}),
			checker: ModelRef('claude-haiku-5-5').prefault({}),
			dailyCalls: z.int().min(0).default(60),
			monthlyBudgetUsd: z.number().min(0).default(5),
			spentThisMonthUsd: z.number().min(0).default(0)
		})
		.prefault({}),
	voice: z
		.object({
			tts: z.boolean().default(true),
			stt: z.boolean().default(false),
			sttProvider: z.enum(['azure', 'openai', 'uthpc', 'none']).default('none')
		})
		.prefault({}),
	calmMode: z.boolean().default(false),
	quality: z.enum(['low', 'high']).default('high')
});
export type Settings = z.infer<typeof Settings>;

/** Seconds of play left now: the session, or what is left of today, whichever is less. */
export function secondsLeft(s: Settings, playedThisSession = 0) {
	const day = (s.session.perDayMinutes + s.session.extraToday) * 60 - s.usage.seconds;
	return Math.max(0, Math.min(s.session.minutes * 60 - playedThisSession, day));
}
