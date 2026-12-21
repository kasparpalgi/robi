// Which speech-to-text service understands the child best (task 016)? Every recording in
// data/stt-samples/ (made at /vanem/haal) goes to every provider whose key is in `.env`.
//   npm run eval:stt                 the recordings in data/stt-samples/
//   npm run eval:stt -- <folder>     another folder with WAV files and a samples.json
import { configured } from '#lib/server/speech/stt.ts';
import { compare, createSamples, samples } from '#lib/server/speech/samples.ts';

const folder = process.argv[2];
const all = await (folder ? createSamples(folder) : samples).all();
const providers = configured();
if (!all.length) {
	console.error('No recordings yet: open /vanem/haal and record the 10 wishes with the child.');
	process.exit(1);
}
if (!providers.length) {
	console.error('No provider has its key: see "Voice input" in .env.example.');
	process.exit(1);
}
const scores = await compare(all, providers);
for (const s of scores) {
	console.log(`\n${s.id}`);
	console.table(s.heard);
}
console.table(
	scores.map((s) => ({
		provider: s.id,
		'word error rate': `${(s.wer * 100).toFixed(1)} %`,
		understood: `${s.understood}/${s.of}`,
		'median ms': s.ms
	}))
);
const [best] = scores;
console.log(
	best.understood
		? `Best on these ${all.length} recordings: ${best.id}`
		: 'No provider understood anything: check the keys and the recordings.'
);
