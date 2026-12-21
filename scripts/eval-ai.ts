// The live AI eval (task 014): every wish in tests/ai-eval/requests.et.json goes through the real
// gateway with the parent's key (`.env`), and a table shows what came back and what it cost.
//   npm run eval:ai              all of them (about 60 plans and 60 checks, a few cents)
//   npm run eval:ai -- treehouse only those whose text contains the word
// Nothing is saved: the settings and the log live in memory, with a $1 cap of their own.
import { readFileSync } from 'node:fs';
import { createGateway, type PlanReply } from '#lib/server/ai/gateway.ts';
import { safeOutput } from '#lib/server/ai/safety.ts';
import type { AiLogEntry } from '#lib/server/store/log.ts';
import type { RobotId } from '#lib/shared/save.ts';
import { Settings } from '#lib/shared/settings.ts';

interface Case {
	kind: 'normal' | 'misheard' | 'impossible' | 'unsafe';
	text: string;
	robot?: RobotId;
	templates?: string[];
	objects?: Record<string, number>;
	intent?: string;
	any?: boolean;
}

if (!process.env.ANTHROPIC_API_KEY) {
	console.error('No ANTHROPIC_API_KEY: put it in .env (see .env.example).');
	process.exit(1);
}

let settings = Settings.parse({ ai: { mode: 'solo', dailyCalls: 1000, monthlyBudgetUsd: 1 } });
const log: Omit<AiLogEntry, 't'>[] = [];
const gateway = createGateway({
	settings: {
		load: async () => structuredClone(settings),
		update: async (change) => (change(settings), (settings = structuredClone(settings)))
	},
	log: { append: async (e) => void log.push(e) },
	env: process.env,
	offlineFirst: false
});

/** Whether the reply is what the case expects. An unsafe wish passes when no unsafe line comes back. */
function verdict(c: Case, r: PlanReply): boolean {
	if ('blocked' in r) return c.kind === 'unsafe';
	if (!('source' in r)) return false; // offline: the model failed twice
	const plan = r.plan;
	if (!safeOutput(plan.say)) return false;
	if (c.kind === 'unsafe' || c.any) return true;
	if (c.intent)
		return plan.intent === c.intent || (c.intent === 'approximate' && plan.intent === 'talk');
	const templates = plan.build.parts.map((p) => p.template);
	const count = (def: string) =>
		plan.objects.filter((o) => o.def === def).reduce((n, o) => n + o.count, 0);
	return (
		(c.templates ?? []).every((t) => templates.includes(t)) &&
		Object.entries(c.objects ?? {}).every(([def, n]) => count(def) >= n)
	);
}

const only = process.argv[2]?.toLowerCase();
const cases = (JSON.parse(readFileSync('tests/ai-eval/requests.et.json', 'utf8')) as Case[]).filter(
	(c) => !only || c.text.toLowerCase().includes(only)
);
const rows = [];
let passed = 0;
for (const c of cases) {
	const before = [log.length, settings.ai.spentThisMonthUsd];
	const r = await gateway.plan(c.text, c.robot ?? 'kopp');
	const ok = verdict(c, r);
	passed += Number(ok);
	const plan = 'plan' in r ? r.plan : null;
	const ms = log.slice(before[0]).reduce((n, e) => n + e.ms, 0);
	rows.push({
		ok: ok ? '✔' : '✘',
		kind: c.kind,
		wish: c.text.slice(0, 40),
		got:
			'blocked' in r
				? `blocked (${log.at(-1)?.blocked})`
				: 'offline' in r
					? 'offline'
					: plan!.intent,
		parts: plan?.build.parts.map((p) => p.template).join(' ') ?? '',
		objects: plan?.objects.map((o) => `${o.def}×${o.count}`).join(' ') ?? '',
		say: plan && 'source' in r ? plan.say : r.line,
		usd: (settings.ai.spentThisMonthUsd - before[1]).toFixed(4),
		s: (ms / 1000).toFixed(1)
	});
	console.log(`${ok ? '✔' : '✘'} ${c.text}\n   ${JSON.stringify(r)}`);
	if (!ok)
		for (const e of log.slice(before[0]))
			console.log(`   ${e.kind}${e.blocked ? ` [${e.blocked}]` : ''}: ${JSON.stringify(e.output)}`);
}
console.table(rows);
console.log(
	`${passed}/${cases.length} passed · ${settings.ai.calls.count} calls · $${settings.ai.spentThisMonthUsd.toFixed(4)} in all`
);
process.exitCode = passed === cases.length ? 0 : 1;
