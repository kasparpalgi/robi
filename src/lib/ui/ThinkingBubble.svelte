<script lang="ts">
	import { view } from '#lib/game.svelte.ts';

	// Gears that spin over a robot's head while it waits for the AI. When the robot is out of sight, they
	// spin at the bottom, where its words will come.
	let { where }: { where: (mark: string) => [number, number] | null } = $props();
	let at = $state<[number, number] | null>(null);

	$effect(() => {
		const mark = `robot:${view.thinking}`;
		let frame = 0;
		const follow = () => {
			at = where(mark);
			frame = requestAnimationFrame(follow);
		};
		follow();
		return () => cancelAnimationFrame(frame);
	});
</script>

<div
	class="bubble"
	data-testid="thinking"
	style:left={at ? `${at[0]}px` : '50%'}
	style:top={at ? `${Math.max(90, at[1] - 130)}px` : 'calc(100vh - 190px)'}
>
	<span>⚙️</span><span class="back">⚙️</span>
</div>

<style>
	.bubble {
		position: fixed;
		transform: translate(-50%, -50%);
		padding: 8px 18px;
		border-radius: 40px;
		background: rgb(255 255 255 / 0.9);
		font-size: 40px;
		line-height: 1.2;
		pointer-events: none;
		z-index: 2;
	}
	span {
		display: inline-block;
		animation: spin 2s linear infinite;
	}
	.back {
		font-size: 28px;
		animation-direction: reverse;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
