<script lang="ts">
	import { createSpeller, type Lit } from '#lib/audio/spell.ts';
	import { voice } from '#lib/audio/voice.ts';
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { renderFound } from '#lib/render/thumbnails.ts';
	import { ROUND } from '#lib/shared/find.ts';
	import { isLearnt } from '#lib/shared/learning.ts';
	import { WORDS } from '#lib/shared/writing.ts';
	import Face from './Face.svelte';

	// "Loe ja leia": the one who reads sees the word, and never a picture of it. The one who finds sees the friend, and
	// never the word. At the end both see the two of them with the things.
	let {
		where,
		again,
		leave
	}: {
		where: (mark: string) => [number, number] | null; // a mark in the world, on the screen (render/marks.ts)
		again: () => void;
		leave: () => void;
	} = $props();

	const find = $derived(view.find!);
	const word = $derived(find.word);
	const help = $derived(find.help);
	const over = $derived(find.over);
	const picture = $derived(over && renderFound(find.two, over));
	const spell = createSpeller();
	let lit = $state<Lit>(null);
	let turn = 0; // of the spelling: a newer one, or another word, ends it
	let above = $state<[number, number] | null>(null); // where the helping letter is

	$effect(() => {
		void word;
		return () => (turn++, (lit = null));
	});
	$effect(() => {
		if (!help) return;
		const mark = `object:${help.id}`;
		let frame = 0;
		const follow = () => {
			above = where(mark);
			frame = requestAnimationFrame(follow);
		};
		follow();
		return () => cancelAnimationFrame(frame);
	});

	function sound(text: string) {
		const mine = ++turn;
		void spell({
			id: WORDS[text].say,
			text,
			say: (id) => voice.saying(id),
			light: (l) => (lit = l),
			live: () => mine === turn,
			learnt: (letter) => isLearnt(view.learning ?? {}, letter)
		});
	}
</script>

<div class="bar" data-testid="find-bar" data-found={find.n}>
	<button data-testid="find-leave" data-say="ui.close" aria-label={et.ui.close} onclick={leave}>
		✖️
	</button>
	{#each { length: ROUND }, i (i)}<i class={{ full: i < find.n }}></i>{/each}
</div>

{#if over}
	<div class="shade">
		<div class="card" data-testid="find-over">
			<img src={picture} alt="" data-things={over.join(' ')} />
			<button
				class="again"
				data-testid="find-again"
				data-say="ui.again"
				aria-label={et.ui.again}
				onclick={again}
			>
				🔁
			</button>
		</div>
	</div>
{:else if find.cheer}
	<div class="cheer" data-testid="find-cheer">
		{#each find.two as face, i (i)}<Face {...face} size={150} />{/each}
		<span>🎉</span>
	</div>
{:else if word}
	<div class="word" data-testid="find-word">
		<div class="letters">
			{#each word as letter, i (i)}
				<span class={{ big: lit === i, all: lit === 'all' }}>{letter}</span>
			{/each}
		</div>
		<button data-testid="find-sound" aria-label={et.ui.listen} onclick={() => sound(word)}>
			🔊
		</button>
		<span>🗣️</span>
		<Face {...find.two[1]} size={90} />
	</div>
{:else}
	<div class="seek" data-testid="find-seek">
		<Face {...find.two[1]} size={90} />
		<span>🗣️</span><span>👂</span><span>🔎</span>
	</div>
	{#if help && above}
		<div class="help" data-testid="find-help" style:left="{above[0]}px" style:top="{above[1]}px">
			{help.letter}
		</div>
	{/if}
{/if}

<style>
	.bar {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 16px 8px 8px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.6);
		z-index: 5;
	}
	i {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.9);
		box-shadow: inset 0 0 0 2px rgb(0 0 0 / 0.12);
	}
	.full {
		background: #ffb870;
	}
	button {
		width: 80px;
		height: 80px;
		border-radius: 24px;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.8);
		font-size: 40px;
		line-height: 1;
		touch-action: manipulation;
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	.word,
	.seek {
		position: fixed;
		left: 50%;
		top: 16px;
		translate: -50%;
		max-width: 94vw;
		box-sizing: border-box;
		padding: 14px 24px;
		border-radius: 32px;
		background: rgb(255 255 255 / 0.95);
		display: flex;
		align-items: center;
		gap: 14px;
		font-size: 48px;
		z-index: 2;
	}
	.word {
		top: 130px;
		flex-wrap: wrap;
		justify-content: center;
	}
	.seek {
		pointer-events: none;
	}
	.letters {
		flex-basis: 100%;
		text-align: center;
		color: #3b3b4f;
		font:
			800 min(110px, 6.4vw) / 1.2 system-ui,
			sans-serif;
		letter-spacing: 0.06em;
	}
	.letters span {
		display: inline-block;
		transition: scale 0.15s;
	}
	.big {
		scale: 1.4;
		color: #c2410c;
	}
	.all {
		color: #c2410c;
	}
	.help {
		position: fixed;
		translate: -50% -190%;
		width: 84px;
		height: 84px;
		border-radius: 24px;
		border: 5px solid #ffb870;
		background: #fff;
		color: #c2410c;
		display: grid;
		place-items: center;
		font:
			800 56px system-ui,
			sans-serif;
		pointer-events: none;
		z-index: 2;
	}
	.cheer {
		position: fixed;
		left: 50%;
		top: 60px;
		translate: -50%;
		display: flex;
		align-items: center;
		gap: 20px;
		font-size: 120px;
		pointer-events: none;
		z-index: 2;
	}
	.cheer > :global(*) {
		animation: hop 0.35s ease-out infinite alternate;
	}
	.cheer > :global(:nth-child(2)) {
		animation-delay: 0.17s;
	}
	@keyframes hop {
		to {
			translate: 0 -40px;
		}
	}
	.shade {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(59 59 79 / 0.35);
		z-index: 4;
	}
	.card {
		padding: 16px;
		border-radius: 32px;
		background: linear-gradient(#bfe3fa, #eaf6ff);
		display: grid;
		justify-items: center;
		gap: 12px;
	}
	.card img {
		width: min(520px, 80vw, calc(100vh - 220px));
	}
	.again {
		width: 110px;
	}
</style>
