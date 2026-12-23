<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { view } from '#lib/game.svelte.ts';

	// Reads the buttons aloud: a tap on anything with `data-say="<voice id>"` says its name. The
	// capture phase comes first, before the tap can change or remove the button.
	function readAloud(e: MouseEvent) {
		const id = (e.target as Element).closest<HTMLElement>('[data-say]')?.dataset.say;
		if (id) voice.say(id);
	}
	const colors = { kopp: '#ffdf6b', tilk: '#8fd18b', piilu: '#7cc3e6' };
</script>

<svelte:window onclickcapture={readAloud} />

<audio id="voice" data-testid="voice" preload="none"></audio>

<!-- What a robot says: pictures for the child, small text for the grown-up. -->
{#if view.speech}
	<div class="bubble" data-testid="bubble" style:border-color={colors[view.speech.who]}>
		<span class="icons">{view.speech.icons}</span>
		<span>{view.speech.text}</span>
	</div>
{/if}

<style>
	.bubble {
		position: fixed;
		left: 50%;
		bottom: max(28px, env(safe-area-inset-bottom));
		transform: translateX(-50%);
		max-width: min(var(--panel, 420px), calc(100vw - 340px));
		padding: 10px 22px;
		border-radius: 28px;
		border: 5px solid;
		background: rgb(255 255 255 / 0.92);
		color: #3b3b4f;
		font:
			600 var(--text, 18px) system-ui,
			sans-serif;
		text-align: center;
		pointer-events: none;
		z-index: 2;
	}
	.icons {
		display: block;
		font-size: 52px;
		line-height: 1.2;
	}
</style>
