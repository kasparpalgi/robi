<script lang="ts">
	import { untrack } from 'svelte';
	import { voice } from '#lib/audio/voice.ts';
	import { et } from '#lib/i18n/et.ts';
	import HoldToTalk from '#lib/ui/HoldToTalk.svelte';
	import Scores from './Scores.svelte';

	// For the child, with a parent beside them: a robot's wish in pictures, 🔊 says it, the child holds 🎤 and
	// repeats it. A star for each. Below, for the parent: the comparison.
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
	let busy = $state(false);
	let problem = $state('');
	let mine = $state(''); // what the child just said, to listen to
	const id = $derived(ids[at]);

	function go(to: number) {
		at = (to + ids.length) % ids.length;
		mine = problem = '';
		voice.say(`wishes.${ids[at]}`);
	}
	async function heard(wav: Blob | null) {
		problem = '';
		if (!wav) return void (problem = 'Hoia nuppu all, kuni räägid.');
		busy = true;
		const url = `/api/parent/samples?id=${id}`;
		const res = await fetch(url, { method: 'PUT', body: wav }).catch(() => null);
		busy = false;
		if (!res?.ok) return void (problem = 'Salvestamine ei õnnestunud. Proovi uuesti.');
		if (!done.includes(id)) done.push(id);
		mine = `${url}&t=${Date.now()}`;
	}
</script>

<svelte:head><title>Hääle näited</title></svelte:head>

<main>
	<p><a href="/vanem">← Vanema ala</a></p>
	<h1>Ütle robotile!</h1>
	<p class="stars" data-testid="stars">
		{#each ids as i, n (i)}
			<button class={{ now: n === at }} aria-label={et.wishes[i]} onclick={() => go(n)}>
				{done.includes(i) ? '⭐' : '⚪'}
			</button>
		{/each}
	</p>
	<div class="card">
		<div class="picture">🤖 {PICTURES[id]}</div>
		<p class="wish" data-testid="wish">{et.wishes[id]}</p>
		<div class="row">
			<button class="big" aria-label="Kuula" onclick={() => voice.say(`wishes.${id}`)}>🔊</button>
			<HoldToTalk
				{heard}
				{busy}
				failed={() => (problem = 'Mikrofoni ei saa kasutada. Luba see brauseris (vaata juhendit).')}
			/>
			<button class="big" aria-label="Järgmine" onclick={() => go(at + 1)}>➡️</button>
		</div>
		{#if mine}
			<!-- svelte-ignore a11y_media_has_caption, a11y_autoplay -->
			<audio src={mine} controls autoplay data-testid="mine"></audio>
		{/if}
		{#if problem}<p role="alert">{problem}</p>{/if}
	</div>
	<p class="small">Vajuta 🔊, kuula, hoia 🎤 all ja ütle sama. Siis ➡️.</p>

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
	.row {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 24px;
		margin-bottom: 1rem;
	}
	.big {
		width: 80px;
		height: 80px;
		border: 0;
		border-radius: 24px;
		background: white;
		font-size: 40px;
	}
	.small {
		font-size: 16px;
		color: #555;
	}
</style>
