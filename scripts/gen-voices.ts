// Records every line of the bank into static/voice/<id>.ogg. Only new and changed lines are made:
// manifest.json remembers the hash of text + speaker + speed (+ cut) behind each file.
//   npm run voices            record what is missing
//   npm run voices -- --list  print every line, to read through
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SPEAKERS, recordingOf } from '#lib/audio/voices.ts';
import { bank } from '#lib/i18n/bank.ts';
import { speechHash, synthesize, type Speech } from '#lib/server/speech/tts.ts';

const DIR = 'static/voice';
const MANIFEST = join(DIR, 'manifest.json');
const SAMPLE = 'Tere! Vaata, mida ma leidsin! Kas ehitame koos suure maja?';
const AT_ONCE = 4; // a free public service: be gentle

if (process.argv.includes('--list')) {
	for (const [id, { who, text }] of Object.entries(bank))
		console.log(`${who.padEnd(9)} ${id.padEnd(28)} ${text}`);
	process.exit();
}

// The service leaves about 0.6 s of silence at both ends, which would make a button feel slow.
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04';
const WHOLE = `${TRIM},areverse,${TRIM.replace('0.04', '0.12')},areverse`;
// A part of the recording, with soft ends so that it does not click.
const part = ([from, to, louder = 0]: NonNullable<Speech['cut']>) =>
	`atrim=${from}:${to},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${(to - from - 0.03).toFixed(3)}:d=0.03,volume=${louder}dB,apad=pad_dur=0.1`;
function toOpus(wav: Buffer, path: string, cut: Speech['cut']) {
	const filter = cut ? part(cut) : WHOLE;
	const args = ['-v', 'error', '-y', '-i', 'pipe:0', '-af', filter];
	const codec = ['-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', '-bitexact'];
	const run = spawnSync('ffmpeg', [...args, ...codec, path], { input: wav });
	if (run.status !== 0) throw new Error(`ffmpeg: ${run.error?.message ?? run.stderr}`);
}

const wanted: [string, Speech][] = [
	...Object.entries(bank).map(([id, line]): [string, Speech] => [id, recordingOf(line)]),
	...SPEAKERS.map((speaker): [string, Speech] => [
		`samples/${speaker}`,
		{ text: SAMPLE, speaker, speed: 1 }
	])
];
const file = (id: string) => join(DIR, `${id}.ogg`);

mkdirSync(join(DIR, 'samples'), { recursive: true });
const old: Record<string, string> = existsSync(MANIFEST)
	? JSON.parse(readFileSync(MANIFEST, 'utf8'))
	: {};
const have = new Map<string, string>(); // what is recorded and up to date
const todo: [string, Speech][] = [];
for (const [id, speech] of wanted) {
	const hash = speechHash(speech);
	if (old[id] === hash && existsSync(file(id))) have.set(id, hash);
	else todo.push([id, speech]);
}

// The recordings of lines that no longer exist.
const ids = new Set(wanted.map(([id]) => id));
for (const name of readdirSync(DIR, { recursive: true, encoding: 'utf8' }))
	if (name.endsWith('.ogg') && !ids.has(name.slice(0, -4))) rmSync(join(DIR, name));

let requests = 0;
let failed = 0;
async function worker() {
	for (let next = todo.shift(); next; next = todo.shift()) {
		const [id, speech] = next;
		try {
			requests++;
			toOpus(await synthesize(speech, 90_000), file(id), speech.cut);
			have.set(id, speechHash(speech));
		} catch (e) {
			failed++;
			console.error(`${id}: ${(e as Error).message}`);
		}
	}
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));

const manifest = Object.fromEntries([...have].sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(MANIFEST, JSON.stringify(manifest, null, '\t') + '\n');
console.log(`${wanted.length} lines, ${requests} requests, ${failed} failed`);
if (failed) process.exit(1);
