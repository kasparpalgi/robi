<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createMatchTool } from '#lib/input/matchTool.ts';
	import { palette } from '#lib/render/palette.ts';
	import { SIDE_COLORS } from '#lib/sim/course.ts';
	import { WINS } from '#lib/sim/match/match.ts';
	import { me } from '#lib/me.ts';
	import Face from './Face.svelte';
	import Hand from './Hand.svelte';

	// Football on screen (sim/match/): who plays on each side and their goals as ⚽⚽⚽, 3-2-1, and a big ⚽, which runs to the
	// ball and kicks it. No text and no time.
	let {
		where,
		tool
	}: {
		where: (mark: string) => [number, number] | null;
		tool: ReturnType<typeof createMatchTool>;
	} = $props();

	const match = $derived(view.match!);
	let kicked = $state(false); // the child knows how: the hand goes
	$effect(() => {
		if (match.runs) kicked = true;
	});
	const css = (side: number) =>
		`#${palette.blocks[SIDE_COLORS[side]].toString(16).padStart(6, '0')}`;
</script>

<div class="strip" data-testid="match" data-step={match.step}>
	{#each match.sides as mates, side (side)}
		<div class={{ side: true, right: side }} style:--color={css(side)}>
			<span class="faces">
				{#each mates as { id, avatar } (id)}
					{#if avatar && id !== me}
						<Face {...avatar} size={48} />
					{:else}
						<img src={view.thumbs[avatar ? 'me' : `robot.${id}`]} alt="" width="48" height="48" />
					{/if}
				{/each}
			</span>
			<span class="goals" data-testid="match-goals-{side}" data-goals={match.goals[side]}>
				{#each { length: WINS }, i (i)}<i class={{ got: i < match.goals[side] }}>⚽</i>{/each}
			</span>
		</div>
	{/each}
</div>

{#if match.step === 'count'}
	{#key match.left}<div class="count">{match.left || ''}</div>{/key}
{:else if match.step === 'over'}
	<div class="end" data-testid="match-over">
		<div class="cup">🎉🏆🎉</div>
		{#if view.door !== 'in'}
			<button
				class="again"
				data-testid="match-again"
				data-say="ui.again"
				aria-label={et.ui.again}
				title={et.ui.again}
				onclick={tool.start}
			>
				🔁
			</button>
		{/if}
	</div>
{:else}
	{#if match.step === 'play' && !kicked}<Hand marks={['match']} {where} />{/if}
	<button
		class={{ kick: true, calls: !kicked, on: match.runs }}
		data-testid="match-kick"
		data-say="ui.kick"
		aria-label={et.ui.kick}
		title={et.ui.kick}
		onclick={tool.kick}
	>
		⚽
	</button>
{/if}

{#if match.mine}
	<button
		class="leave"
		data-testid="match-leave"
		data-say="ui.close"
		aria-label={et.ui.close}
		title={et.ui.close}
		onclick={tool.leave}
	>
		✖️
	</button>
{/if}

<style>
	.strip {
		position: fixed;
		top: 16px;
		left: 50%;
		translate: -50%;
		display: flex;
		gap: 10px;
		pointer-events: none;
	}
	.side {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 12px;
		border-radius: 24px;
		border: 5px solid var(--color);
		background: rgb(255 255 255 / 0.85);
	}
	.right {
		flex-direction: row-reverse;
	}
	.faces {
		display: flex;
	}
	.goals {
		display: flex;
		gap: 2px;
		font-size: 34px;
		line-height: 1;
	}
	.right .goals {
		flex-direction: row-reverse;
	}
	i {
		font-style: normal;
		opacity: 0.2;
	}
	.got {
		opacity: 1;
		animation: pop 0.4s ease-out 3 alternate;
	}
	@keyframes pop {
		to {
			scale: 1.5;
		}
	}
	.count {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		color: #fff;
		font:
			800 220px system-ui,
			sans-serif;
		text-shadow: 0 6px 24px rgb(0 0 0 / 0.45);
		pointer-events: none;
		animation: shrink 1s ease-in both;
	}
	@keyframes shrink {
		from {
			scale: 1.4;
		}
		to {
			scale: 0.7;
			opacity: 0.4;
		}
	}
	.end {
		position: fixed;
		left: 50%;
		top: 26%;
		translate: -50%;
		display: grid;
		justify-items: center;
		gap: 10px;
		z-index: 2;
	}
	.cup {
		font-size: min(100px, 20vh);
		line-height: 1;
		animation: bounce 0.7s ease-out infinite alternate;
	}
	@keyframes bounce {
		to {
			translate: 0 -14px;
		}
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
	.again {
		width: 110px;
		height: 110px;
		font-size: 56px;
		background: rgb(255 223 107 / 0.95);
	}
	.leave {
		position: fixed;
		top: 16px;
		right: max(16px, env(safe-area-inset-right));
	}
	.kick {
		position: fixed;
		right: max(150px, calc(env(safe-area-inset-right) + 150px)); /* left of the jump button */
		bottom: max(28px, env(safe-area-inset-bottom));
		width: 124px;
		height: 124px;
		border-radius: 50%;
		background: rgb(155 225 93 / 0.9);
		font-size: 72px;
		z-index: 3; /* over what a robot says */
	}
	.calls {
		animation: call 0.7s ease-in-out infinite alternate;
	}
	@keyframes call {
		to {
			box-shadow: 0 0 0 14px rgb(155 225 93 / 0.55);
		}
	}
	.on,
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	/* A phone on its side. */
	@media (max-height: 500px) {
		.strip {
			top: 8px;
		}
		.side {
			padding: 2px 8px;
			border-width: 4px;
			gap: 6px;
		}
		.side :global(img) {
			width: 34px;
			height: 34px;
		}
		.goals {
			font-size: 22px;
		}
		.kick {
			width: 84px;
			height: 84px;
			font-size: 48px;
			bottom: max(12px, env(safe-area-inset-bottom));
		}
		.leave {
			width: 60px;
			height: 60px;
		}
	}
</style>
