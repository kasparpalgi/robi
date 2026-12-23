<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { FLIGHT } from '#lib/input/letterTool.ts';

	// "Kus on see täht?": Kopp, who says the sound again when tapped, and three letters. The letters have no
	// `data-say`: the mouse on one must not tell which it is.
	let {
		choose,
		sound,
		close
	}: { choose: (letter: string) => void; sound: () => void; close: () => void } = $props();

	const question = $derived(view.letter);
	const COLORS = ['#ff8a8a', '#7cc3e6', '#8fd18b'];

	/** The right letter flies to where its block lands. */
	function flight(fly: [number, number] | null) {
		return (el: HTMLElement) => {
			if (!fly) return;
			const { x, y, width, height } = el.getBoundingClientRect();
			el.style.translate = `${fly[0] - x - width / 2}px ${fly[1] - y - height / 2}px`;
			el.style.scale = '0.25';
		};
	}
</script>

{#if question}
	<div class={{ card: true, flying: question.fly }} data-testid="letter-card">
		<button
			class="kopp"
			data-testid="letter-sound"
			data-read="ui.listen"
			aria-label={et.ui.listen}
			title={et.ui.listen}
			onclick={sound}
		>
			{#if view.thumbs['robot.kopp']}<img src={view.thumbs['robot.kopp']} alt="" />{/if}
			<span>🔊</span>
		</button>
		{#each question.options as letter, i (letter)}
			{const it = $derived(question.picked !== null && letter === question.letter)}
			<button
				class={{ letter: true, it, other: question.picked !== null && !it }}
				data-testid="letter-{letter}"
				style:border-color={COLORS[i]}
				style:transition-duration="{FLIGHT}ms"
				onclick={() => choose(letter)}
				{@attach flight(it ? question.fly : null)}
			>
				{letter}
			</button>
		{/each}
		<button
			class="close"
			data-testid="letter-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			title={et.ui.close}
			onclick={close}
		>
			✖️
		</button>
	</div>
{/if}

<style>
	.card {
		position: fixed;
		top: 112px;
		left: 50%;
		transform: translateX(-50%);
		padding: 16px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.75);
		display: flex;
		align-items: center;
		gap: min(16px, 1.5vw);
		z-index: 1;
		animation: rise 0.5s ease-out;
	}
	button {
		padding: 0;
		border-radius: 24px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		line-height: 1;
		touch-action: manipulation;
	}
	.kopp {
		position: relative;
		width: min(110px, 15vw);
		aspect-ratio: 1;
	}
	.kopp img {
		width: 100%;
	}
	.kopp span {
		position: absolute;
		right: 2px;
		bottom: 2px;
		font-size: 34px;
	}
	.letter {
		width: min(136px, 18vw);
		aspect-ratio: 1;
		border-width: 12px;
		background: #fffdf6;
		color: #3b3b4f;
		font:
			800 min(88px, 11vw) / 1 system-ui,
			sans-serif;
		transition-property: translate, scale, opacity;
		transition-timing-function: ease-in;
	}
	.other {
		opacity: 0.35;
	}
	.it {
		box-shadow: 0 0 0 8px #ffe066;
		animation: glow 0.45s ease-in-out infinite alternate;
	}
	.flying {
		background: none;
	}
	.flying > :not(.it) {
		opacity: 0;
	}
	.close {
		width: 64px;
		height: 64px;
		font-size: 26px;
	}
	@keyframes glow {
		to {
			box-shadow: 0 0 36px 14px #ffe066;
		}
	}
	@keyframes rise {
		from {
			translate: 0 -40px;
			opacity: 0;
		}
	}
</style>
