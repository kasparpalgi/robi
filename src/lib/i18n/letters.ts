// The sound of each letter, as Estonian children learn them: M is "mmm", not "emm" (doc/plan/09-reading.md).
// The speech service can only say a consonant's name, so its sound is cut out of a syllable: `cut` is
// from and to in seconds, and how much louder (dB). The service always answers a text with the same
// recording, so the cuts hold until `say` or `speed` changes.
export interface Sound {
	say: string;
	speed: number;
	cut?: readonly [from: number, to: number, louder?: number];
}

const vowel = (say: string): Sound => ({ say, speed: 0.6 });

export const letters: Record<string, Sound> = {
	A: vowel('aa'),
	E: vowel('ee'),
	I: vowel('ii'),
	O: vowel('oo'),
	U: vowel('uu'),
	Õ: vowel('õõ'),
	Ä: vowel('ää'),
	Ö: vowel('öö'),
	Ü: vowel('üü'),
	H: { say: 'ehh', speed: 0.5, cut: [0.82, 1.02, 14] },
	J: { say: 'ejj', speed: 0.5, cut: [1.02, 1.18, 3] },
	L: { say: 'ell', speed: 0.5, cut: [0.92, 1.15, 3] },
	M: { say: 'emm', speed: 0.5, cut: [0.84, 1.06] },
	N: { say: 'ann', speed: 0.5, cut: [0.92, 1.27] },
	R: { say: 'arr', speed: 0.5, cut: [0.88, 1.14, 8] },
	S: { say: 'ess', speed: 0.5, cut: [0.84, 1.1, 6] },
	Ž: { say: 'ožž', speed: 0.5, cut: [0.85, 1.1, 10] },
	V: { say: 'evv', speed: 0.5, cut: [1.04, 1.19, 3] },
	// A stop has no sound of its own: the shortest vowel after it, as a teacher says it.
	B: { say: 'bu', speed: 0.5, cut: [0.79, 0.91, 10] },
	D: { say: 'dõ', speed: 0.7, cut: [0.98, 1.09] },
	G: { say: 'gu', speed: 0.5, cut: [0.81, 0.92] },
	K: { say: 'kõ', speed: 0.7, cut: [0.74, 0.87] },
	P: { say: 'põ', speed: 0.7, cut: [0.87, 1] },
	T: { say: 'tõ', speed: 0.7, cut: [0.91, 1.05] }
};

const PLAIN: Record<string, string> = { Õ: 'oo', Ä: 'ae', Ö: 'oe', Ü: 'ue', Ž: 'zh' };
/** The voice id of a letter's sound: a plain file name, different for A and Ä. */
export const letterId = (letter: string) => `letter.${PLAIN[letter] ?? letter.toLowerCase()}`;

const LONGEST = 10; // a longer word is only read whole: nobody waits for 14 letters
/** Is the word spelled out letter by letter? One or two words, and not a sentence. */
export const canSpell = (text: string) => text.length <= LONGEST && !/[.!?]/.test(text);
