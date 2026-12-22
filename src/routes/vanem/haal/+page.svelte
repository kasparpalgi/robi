<script lang="ts">
	import { untrack } from 'svelte';
	import { voice } from '#lib/audio/voice.ts';
	import { et } from '#lib/i18n/et.ts';
	import { listenForWords } from '#lib/input/mic.ts';
	import Scores from './Scores.svelte';

	// For the parent and the child together, one wish at a time: the parent reads out what to say and presses
	// "Salvesta", the game says "Robi, ütle nüüd!" and waits until the child has said it. A star for each.
	// Below, for the parent: the comparison.
	let { data, form } = $props();

	const PICTURES: Record<keyof typeof et.wishes, string> = {
		tower: '🔨🗼',
		castle: '🔨🏰',
		treehouse: '🔨🌳🏠',
		bridge: '🔨🌉',
		blocks: '📦🧱',
		flower: '🌱🌷',
		water: '💧🥕',
		harvest: '🧺🥕',
		cave: '🔭🕳️',
		come: '👋👣'
	};
	const ids = Object.keys(PICTURES) as (keyof typeof PICTURES)[];

	let done = $state(untrack(() => [...data.done]));
	let at = $state(
		untrack(() =>
			Math.max(
				0,
				ids.findIndex((id) => !data.done.includes(id))
			)
		)
	);
	let stage = $state<'idle' | 'ask' | 'listen' | 'save'>('idle');
	const LABELS = {
		idle: '🔴 Salvesta',
		ask: '🔊 Kuula…',
		listen: '🎤 Räägi! (Vajuta, kui valmis)',
		save: '💭 Salvestan…'
	};
	let enough = new AbortController();
	let gone = false;
	let problem = $state('');
	let mine = $state(''); // what the child just said, to listen to
	const id = $derived(ids[at]);

	function go(to: number) {
		at = (to + ids.length) % ids.length;
		mine = problem = '';
	}
	async function record() {
		if (stage === 'listen') return enough.abort(); // it did not notice that the child has finished
		if (stage !== 'idle') return;
		mine = problem = '';
		stage = 'ask';
		enough = new AbortController();
		const ask = async () => {
			await voice.saying('ui.sayNow');
			stage = 'listen';
		};
		try {
			const wav = await listenForWords(ask, enough.signal);
			if (gone) return;
			stage = 'save';
			if (wav) await save(wav);
			else problem = 'Ma ei kuulnud midagi. Proovi uuesti.';
		} catch {
			problem = 'Mikrofoni ei saa kasutada. Luba see brauseris (vaata juhendit).';
		}
		stage = 'idle';
	}
	async function save(wav: Blob) {
		const url = `/api/parent/samples?id=${id}`;
		const res = await fetch(url, { method: 'PUT', body: wav }).catch(() => null);
		if (!res?.ok) return void (problem = 'Salvestamine ei õnnestunud. Proovi uuesti.');
		if (!done.includes(id)) done.push(id);
		mine = `${url}&t=${Date.now()}`;
	}
	$effect(() => () => {
		gone = true;
		enough.abort(); // off the page: let the microphone go
	});
</script>

<svelte:head><title>Hääle näited</title></svelte:head>

<main>
	<p><a href="/vanem">← Vanema ala</a></p>
	<h1>Samm {at + 1} / {ids.length}</h1>
	<p class="stars" data-testid="stars">
		{#each ids as i, n (i)}
			<button
				class={{ now: n === at }}
				aria-label={et.wishes[i]}
				disabled={stage !== 'idle'}
				onclick={() => go(n)}
			>
				{done.includes(i) ? '⭐' : '⚪'}
			</button>
		{/each}
	</p>
	<div class="card">
		<div class="picture">🤖 {PICTURES[id]}</div>
		<p>1. Ütle Robile, et ta peab ütlema:</p>
		<p class="wish" data-testid="wish">„{et.wishes[id]}“</p>
		<p>2. Vajuta „Salvesta“. Mäng ütleb „{et.ui.sayNow}“ ja ootab, kuni Robi räägib.</p>
		<button class={['record', stage]} data-testid="record" onclick={record}>{LABELS[stage]}</button>
		{#if problem}<p role="alert">{problem}</p>{/if}
		{#if mine}
			<p>3. Kuulake. Kui on hästi, minge edasi. Kui ei, salvestage uuesti.</p>
			<!-- svelte-ignore a11y_media_has_caption, a11y_autoplay -->
			<audio src={mine} controls autoplay data-testid="mine"></audio>
		{/if}
		<p>
			<button disabled={stage !== 'idle'} onclick={() => voice.say(`wishes.${id}`)}>
				🔊 Näita ette
			</button>
			<button disabled={stage !== 'idle'} onclick={() => go(at + 1)}>Järgmine ➡️</button>
		</p>
		{#if done.length === ids.length}
			<p><strong>⭐ Kõik on salvestatud!</strong> Nüüd vajuta all „Võrdle teenuseid“.</p>
		{/if}
	</div>

	<h2>Vanemale</h2>
	<p class="small">
		Salvestatud {done.length} / {ids.length}. Failid on ainult serveris (<code>
			data/stt-samples/
		</code>). Võrdlemisel saadetakse need teenustele, mille võti on olemas.
	</p>
	<Scores ready={data.ready} scores={form?.scores ?? []} recorded={done.length} />
	{#if done.length}
		<form method="POST" action="?/clear"><button>Kustuta kõik näited</button></form>
	{/if}
</main>

<style>
	:global(html:has(main), body:has(main)) {
		overflow: auto;
	}
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1rem;
		font:
			18px/1.5 system-ui,
			sans-serif;
	}
	h1,
	.stars,
	.card {
		text-align: center;
	}
	.stars button {
		border: 3px solid transparent;
		border-radius: 12px;
		background: none;
		font-size: 28px;
		padding: 2px;
	}
	.stars .now {
		border-color: #ff9a3c;
	}
	.card {
		padding: 1rem;
		border-radius: 28px;
		background: #e8f4ff;
	}
	.picture {
		font-size: 72px;
		line-height: 1.2;
	}
	.wish {
		font-size: 32px;
		font-weight: 700;
		margin: 0.5rem 0 1rem;
	}
	.card button {
		padding: 0.6rem 1.2rem;
		border: 0;
		border-radius: 18px;
		background: white;
		font-size: 20px;
	}
	.card .record {
		padding: 1rem 2rem;
		font-size: 28px;
	}
	.card .listen {
		background: #ff8f7a;
	}
	.small {
		font-size: 16px;
		color: #555;
	}
</style>
