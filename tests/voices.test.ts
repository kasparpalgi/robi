import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPEAKERS, voices } from '#lib/audio/voices.ts';
import { bank, voiceId } from '#lib/i18n/bank.ts';
import { et } from '#lib/i18n/et.ts';
import { CATEGORIES, catalog } from '#lib/sim/catalog/index.ts';
import { MAX_CHARS, speechHash } from '#lib/server/speech/tts.ts';

const manifest: Record<string, string> = JSON.parse(
	readFileSync('static/voice/manifest.json', 'utf8')
);
const lines = Object.entries(bank);
const countStrings = (w: unknown): number =>
	typeof w === 'string' ? 1 : Object.values(w as object).reduce((n, x) => n + countStrings(x), 0);

describe('the line bank', () => {
	it('has every string of et.ts, every object and every category', () => {
		const words = lines.filter(([id, l]) => l.who === 'narrator' && !id.startsWith('obj.'));
		expect(words).toHaveLength(countStrings(et)); // no two paths became the same id
		for (const def of Object.values(catalog)) expect(bank[def.voiceId].text).toBe(def.nameEt);
		for (const c of CATEGORIES)
			expect(bank[voiceId(`categories.${c}`)].text).toBe(et.categories[c]);
	});

	it('is recorded: run `npm run voices` if this fails', () => {
		const stale = lines.filter(([id, { who, text }]) => {
			const { speaker, speed } = voices[who];
			return (
				manifest[id] !== speechHash({ text, speaker, speed }) ||
				!existsSync(`static/voice/${id}.ogg`)
			);
		});
		expect(stale.map(([id]) => id)).toEqual([]);
	});

	it('has a sample of all 12 speakers', () => {
		expect(SPEAKERS).toHaveLength(12);
		for (const s of SPEAKERS) expect(existsSync(`static/voice/samples/${s}.ogg`), s).toBe(true);
	});

	it.each(lines)(
		'%s is short, informal and has plain letters in its id',
		(id, { text, who, icons }) => {
			expect(id).toMatch(/^[a-zA-Z0-9.]+$/);
			expect(text.length).toBeLessThanOrEqual(MAX_CHARS);
			// At most two sentences, not counting a one-word call such as "Tere!" or "Valmis!".
			const sentences = text.split(/[.!?]+/).filter((s) => s.trim().includes(' '));
			expect(sentences.length).toBeLessThanOrEqual(2);
			expect(text).not.toMatch(
				/\b(teie|teid|vajutage|palun vajuta|armastan|igatsen|tule tagasi)\b/i
			);
			if (who !== 'narrator') expect(icons).toBeTruthy();
		}
	);
});
