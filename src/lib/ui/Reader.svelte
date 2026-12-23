<script lang="ts">
	import { createSpeller, type Lit } from '#lib/audio/spell.ts';
	import { voice } from '#lib/audio/voice.ts';
	import { view } from '#lib/game.svelte.ts';
	import { bank } from '#lib/i18n/bank.ts';
	import { isLearnt } from '#lib/shared/learning.ts';

	// Learning to read (doc/plan/09-reading.md), when the parent has turned it on: every text is in big
	// capitals. The mouse resting on a button shows its word and reads it out letter by letter, each
	// letter growing as it sounds. A tap does what it always does, and stops the reading.
	const REST_MS = 400; // a mouse on its way somewhere reads nothing

	let word = $state.raw<{ text: string; x: number; y: number } | null>(null);
	let lit = $state<Lit>(null);
	let over: Element | null = null; // the button under the mouse
	let turn = 0; // of the reading going on: a newer one, or a tap, ends it
	let timer: ReturnType<typeof setTimeout> | undefined;
	const spell = createSpeller();

	$effect(() => {
		document.documentElement.classList.add('reading');
		return () => (stop(), document.documentElement.classList.remove('reading'));
	});

	function stop() {
		turn++;
		clearTimeout(timer);
		word = lit = null;
	}

	function move(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		const at = (e.target as Element).closest<HTMLElement>('[data-read], [data-say]');
		if (at === over) return;
		over = at;
		stop();
		const id = at?.dataset.read ?? at?.dataset.say;
		if (at && id && bank[id]?.who === 'narrator') timer = setTimeout(() => read(at, id), REST_MS);
	}

	function read(at: HTMLElement, id: string) {
		if (!at.isConnected) return;
		const { left, width, bottom } = at.getBoundingClientRect();
		const { text } = bank[id];
		const half = Math.min(innerWidth / 2, text.length * 21 + 40); // the word stays on the screen
		word = {
			text,
			x: Math.min(Math.max(left + width / 2, half), innerWidth - half),
			y: Math.min(bottom - 12, innerHeight - 130)
		};
		const mine = turn;
		void spell({
			id,
			text,
			say: (what) => voice.saying(what),
			light: (l) => (lit = l),
			live: () => mine === turn,
			learnt: (letter) => isLearnt(view.learning ?? {}, letter)
		});
	}
</script>

<svelte:window onpointerover={move} onpointerdowncapture={stop} />

{#if word}
	<div
		class="word"
		data-testid="reader"
		aria-hidden="true"
		style:left="{word.x}px"
		style:top="{word.y}px"
	>
		{#each word.text as letter, i (i)}
			<span class={{ big: lit === i, all: lit === 'all' }}>{letter}</span>
		{/each}
	</div>
{/if}

<style>
	:global(html.reading) {
		--text: 26px;
		--card: 250px;
		--panel: 640px;
		--wide: 900px;
	}
	:global(html.reading :is(button, p, .bubble)) {
		text-transform: uppercase;
		overflow-wrap: anywhere;
	}
	.word {
		position: fixed;
		transform: translateX(-50%);
		max-width: 92vw;
		padding: 22px 28px;
		border-radius: 28px;
		border: 5px solid #ffb870;
		background: rgb(255 255 255 / 0.97);
		color: #3b3b4f;
		font:
			800 44px/1.2 system-ui,
			sans-serif;
		text-align: center;
		text-transform: uppercase;
		pointer-events: none;
		z-index: 3;
	}
	span {
		display: inline-block;
		white-space: pre-wrap;
		transition:
			scale 0.15s,
			margin 0.15s;
	}
	.big {
		scale: 1.7;
		margin: 0 0.35em;
		color: #c2410c;
	}
	.all {
		scale: 1.08;
		color: #c2410c;
	}
</style>
