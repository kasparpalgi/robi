<script lang="ts">
	import { LETTERS, isLearnt, rows, type Learning } from '#lib/shared/learning.ts';
	import { WORDS, canType, canWrite, known } from '#lib/shared/writing.ts';

	// Which letters the child knows, and one thing to do together this week, away from the screen.
	let { learning }: { learning: Learning } = $props();

	const IDEAS = [
		(l: string) => `Otsige kodus koos tähte ${l}: raamatust, piimapakilt, postkastilt.`,
		(l: string) => `Kirjutage sõrmega täht ${l} lumme, liiva või udusele aknale.`,
		(l: string) => `Mõelge kordamööda sõnu, kus on sees ${l}.`,
		(l: string) => `Voolige täht ${l} plastiliinist või laduge see pulkadest.`
	];
	const { learnt, now, notYet } = $derived(rows(learning));
	// The letter that needs it most: one that is being learnt, the weakest first.
	const letter = $derived(
		now.toSorted((a, b) => learning[a].box - learning[b].box)[0] ?? notYet[0] ?? learnt[0]
	);
	const words = $derived(
		Object.keys(WORDS)
			.filter((w) => learning[w])
			.map((w) => (isLearnt(learning, w) ? `${w} ✓` : w))
	);
	const week = Math.floor(Date.now() / (7 * 86_400_000));
</script>

<h2>Tähed</h2>
<dl data-testid="letters">
	{#each [['Selged', learnt], ['Õpib praegu', now], ['Veel ees', notYet]] as const as [name, row] (name)}
		<dt>{name}</dt>
		<dd>{row.join(' ') || '–'}</dd>
	{/each}
</dl>
<p data-testid="letter-idea">
	<strong>Sel nädalal koos:</strong>
	{IDEAS[week % IDEAS.length](letter)} Öelge tähe häält, mitte nime: „mmm“, mitte „emm“.
</p>
<p>
	Kopp küsib tähte kõige rohkem korra kolme minuti jooksul ja ainult siis, kui „Lugema õppimine“ ja
	„Robotid räägivad“ on sees ning „Rahulik ehitamine“ väljas. Selgeks saanud tähte ta enam eraldi ei
	küsi.
</p>

<h2>Kirjutamine</h2>
<p data-testid="writing">
	{#if !canWrite(learning)}
		Algab siis, kui laps on iga tähe kaks korda õigesti leidnud. Praegu on neid {known(learning)
			.length}, kokku {LETTERS.length}.
	{:else if !canType(learning)}
		Avatud: ⌨️ on 💡 kõrval. Laps kirjutab ekraanil olevate tähtedega (A, B, D …). Päris klaviatuur
		hakkab tööle, kui iga täht on neli korda õige olnud.
	{:else}
		Avatud: ⌨️ on 💡 kõrval. Kirjutada saab nii ekraanil kui ka päris klaviatuuriga.
	{/if}
</p>
{#if words.length}<p>Sõnad (✓ on selge): {words.join(', ')}</p>{/if}

<style>
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.3rem 1rem;
	}
	dd {
		margin: 0;
		font-weight: 700;
		letter-spacing: 0.1em;
	}
</style>
