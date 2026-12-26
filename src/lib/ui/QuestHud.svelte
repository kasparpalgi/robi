<script lang="ts">
	import { onlyRing, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createQuestTool } from '#lib/input/questTool.ts';
	import Hand from './Hand.svelte';

	// The adventure on screen (sim/quest/): the animals to find, the stars, the king's jam, and 💦, which runs to what is nearest
	// and washes it. No text, no numbers and no time. The rest of the island goes on, so all its buttons stay.
	let {
		where,
		tool
	}: {
		where: (mark: string) => [number, number] | null;
		tool: ReturnType<typeof createQuestTool>;
	} = $props();

	const quest = $derived(view.quest!);
	const free = $derived(onlyRing()); // also after a tap that came too late and hit a tree: the hand has to lead on
</script>

{#if quest.jammed}<div class="jam"></div>{/if}

{#if free}
	<div class="strip" data-testid="quest" data-step={quest.step}>
		{#if quest.mine && quest.step !== 'party'}
			<button
				class="leave"
				data-testid="quest-leave"
				data-say="ui.close"
				aria-label={et.ui.close}
				title={et.ui.close}
				onclick={tool.leave}
			>
				✖️
			</button>
		{/if}
		{#each quest.animals as { kind, clean } (kind)}
			<span class={{ animal: true, clean }} data-testid="quest-{kind}" data-clean={clean}>
				<img src={view.thumbs[`friend.${kind}`]} alt="" />
				{#if !clean}<img class="over" src={view.thumbs.jam} alt="" />{/if}
			</span>
		{/each}
		{#if quest.king !== null}
			<span class="king" data-testid="quest-king">
				<img src={view.thumbs.king} alt="" />
				<i><b style:width="{quest.king * 100}%"></b></i>
			</span>
		{/if}
		<span class="stars" data-testid="quest-stars" data-got={quest.stars.filter(Boolean).length}>
			{#each quest.stars as got, i (i)}<i class={{ got }}>⭐</i>{/each}
		</span>
	</div>
	{#if quest.step === 'find' && !quest.washes}<Hand marks={['quest']} {where} />{/if}
{/if}

{#if quest.step !== 'party'}
	<button
		class={{ water: true, calls: !quest.washes && !quest.jammed, off: quest.jammed }}
		data-testid="quest-wash"
		data-say="ui.wash"
		aria-label={et.ui.wash}
		title={et.ui.wash}
		onclick={() => tool.wash()}
	>
		{quest.jammed ? '🫐' : '💦'}
	</button>
{/if}

<style>
	.strip {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		max-width: calc(100vw - 130px);
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 8px 14px 8px 8px;
		border-radius: 24px;
		background: rgb(255 255 255 / 0.85);
	}
	button {
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.8);
		line-height: 1;
		touch-action: manipulation;
	}
	.leave {
		width: 56px;
		height: 56px;
		border-radius: 18px;
		font-size: 24px;
	}
	.animal {
		position: relative;
		width: 56px;
		height: 56px;
	}
	.animal img {
		position: absolute;
		inset: 0;
		width: 100%;
	}
	.clean {
		animation: hop 0.35s ease-out 4 alternate;
	}
	@keyframes hop {
		to {
			translate: 0 -10px;
		}
	}
	.king {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.king img {
		width: 56px;
	}
	.king i {
		width: 150px;
		height: 24px;
		border-radius: 12px;
		background: rgb(255 255 255 / 0.9);
		overflow: hidden;
	}
	b {
		display: block;
		height: 100%;
		border-radius: 12px;
		background: #8b3fc7;
		transition: width 0.2s;
	}
	.stars {
		display: flex;
		font-size: 22px;
	}
	.stars i {
		font-style: normal;
		filter: grayscale(1);
		opacity: 0.6;
	}
	.stars .got {
		filter: none;
		opacity: 1;
	}
	.water {
		position: fixed;
		right: max(
			256px,
			calc(env(safe-area-inset-right) + 256px)
		); /* left of 🎤 and the jump button */
		bottom: max(28px, env(safe-area-inset-bottom));
		width: 112px;
		height: 112px;
		border-radius: 50%;
		background: rgb(125 211 252 / 0.9);
		font-size: 60px;
		z-index: 3; /* over what a robot says */
	}
	.calls {
		animation: call 0.7s ease-in-out infinite alternate; /* it glows, and stays where the finger goes */
	}
	@keyframes call {
		to {
			box-shadow: 0 0 0 14px rgb(125 211 252 / 0.55);
		}
	}
	.off {
		background: rgb(180 92 240 / 0.7);
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	/* A phone on its side: the strip is not in the way of what happens. */
	@media (max-height: 500px) {
		.strip {
			gap: 4px;
			padding: 4px 10px 4px 4px;
		}
		.animal,
		.king img {
			width: 38px;
			height: 38px;
		}
		.king i {
			width: 90px;
		}
		.stars {
			font-size: 14px;
		}
		.water {
			width: 92px;
			height: 92px;
			font-size: 48px;
		}
	}
	/* Jam at the edges of the screen, while the child's avatar is covered in it. */
	.jam {
		position: fixed;
		inset: 0;
		background: radial-gradient(ellipse at center, transparent 55%, rgb(139 63 199 / 0.75));
		pointer-events: none;
	}
</style>
