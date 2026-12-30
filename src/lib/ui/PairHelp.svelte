<script lang="ts">
	import { view } from '#lib/game.svelte.ts';

	// Which keys are whose, when a second player has come to this computer (lib/pair.ts, input/keys.ts). It goes by itself, or with a tap.
	// Pictures and letters only: the child's side is on the right, as on the keyboard, and what Kopp says fits between them.
	const SIDES = [
		{ id: 'left', who: '🧑', walk: ['', 'W', '', 'A', 'S', 'D'], jump: 'Q', hand: 'E' },
		{ id: 'right', who: '🧒', walk: ['', '↑', '', '←', '↓', '→'], jump: '␣', hand: '⏎' }
	];
</script>

<div class="sides" data-testid="pair-help">
	{#each SIDES as { id, who, walk, jump, hand } (id)}
		<button aria-label="OK" onclick={() => (view.pairHelp = false)}>
			<span class={{ who: true, big: id === 'left' }}>{who}</span>
			<span class="walk">
				{#each walk as key, i (i)}<kbd class={{ none: !key }}>{key}</kbd>{/each}
			</span>
			<span><kbd>{jump}</kbd>🦘 <kbd>{hand}</kbd>✋</span>
			<span>🎮 <kbd class="a">A</kbd>🦘 <kbd class="x">X</kbd>✋</span>
		</button>
	{/each}
</div>

<style>
	.sides {
		position: fixed;
		inset: auto 112px 24px max(16px, env(safe-area-inset-left)); /* on the right are the buttons of ui/Hud.svelte */
		display: flex;
		justify-content: space-between;
		align-items: end;
		pointer-events: none;
	}
	button {
		display: grid;
		justify-items: center;
		gap: 8px;
		padding: 12px 20px;
		border: 0;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.9);
		font-size: 24px;
		pointer-events: auto;
	}
	.who {
		font-size: 38px;
		line-height: 1;
	}
	.big {
		font-size: 60px;
	}
	.walk {
		display: grid;
		grid-template-columns: repeat(3, 40px);
		gap: 4px;
	}
	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 40px;
		height: 40px;
		box-sizing: border-box;
		border-radius: 10px;
		border: 2px solid #c9c9d6;
		background: #fff;
		font: 700 22px system-ui;
	}
	.none {
		visibility: hidden;
	}
	.a {
		background: #bdf0bd;
	}
	.x {
		background: #bfe3fa;
	}
</style>
