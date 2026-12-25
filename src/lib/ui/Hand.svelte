<script lang="ts">
	// A pulsing ring with a pointing hand on what to tap or go to next (Mark in sim/onboarding.ts).
	let {
		marks,
		where,
		up = false
	}: {
		marks: string[];
		where: (mark: string) => [number, number] | null; // a mark in the world, on the screen (render/marks.ts)
		up?: boolean; // it points from below, out of the way of what is above
	} = $props();

	const WORLD = /^(ahead|race|quest|match|tag|target|robot:|object:)/;
	let spot = $state<{ x: number; y: number; r: number; button: boolean } | null>(null);

	/** The first mark that is on screen: a button that is not pressed yet, or a point in the world. */
	function locate(marks: string[]) {
		for (const mark of marks) {
			if (!WORLD.test(mark)) {
				const el = document.querySelector(`[data-testid="${mark}"]`);
				if (!el || el.classList.contains('on')) continue;
				const box = el.getBoundingClientRect();
				return {
					x: box.x + box.width / 2,
					y: box.y + box.height / 2,
					r: box.width / 2 + 10,
					button: true
				};
			}
			const at = where(mark);
			if (at) return { x: at[0], y: at[1], r: 44, button: false };
		}
		return null;
	}

	$effect(() => {
		const now = marks;
		let frame = 0;
		const follow = () => {
			spot = locate(now);
			frame = requestAnimationFrame(follow);
		};
		if (now.length) follow();
		else spot = null;
		return () => cancelAnimationFrame(frame);
	});
</script>

{#if spot}
	<div
		class="ring"
		data-testid="intro-hand"
		style:left="{spot.x}px"
		style:top="{spot.y}px"
		style:width="{spot.r * 2}px"
		style:height="{spot.r * 2}px"
	>
		<span class={{ hand: true, up: spot.button || up }}>{spot.button || up ? '👆' : '👇'}</span>
	</div>
{/if}

<style>
	.ring {
		position: fixed;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		border: 6px solid #ffe066;
		box-shadow: 0 0 18px #ffe066;
		pointer-events: none;
		z-index: 3;
		animation: pulse 1s ease-in-out infinite alternate;
	}
	.hand {
		position: absolute;
		left: 50%;
		bottom: 100%;
		transform: translateX(-50%);
		font-size: 56px;
		animation: point 0.6s ease-in-out infinite alternate;
	}
	.hand.up {
		top: 100%;
		bottom: auto;
	}
	@keyframes pulse {
		to {
			transform: translate(-50%, -50%) scale(1.25);
			opacity: 0.7;
		}
	}
	@keyframes point {
		to {
			translate: 0 12px;
		}
	}
	.hand.up {
		animation-direction: alternate-reverse;
	}
</style>
