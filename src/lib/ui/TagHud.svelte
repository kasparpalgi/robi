<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createTagTool } from '#lib/input/tagTool.ts';
	import { me } from '#lib/me.ts';
	import Face from './Face.svelte';
	import Hand from './Hand.svelte';

	// Tag with jam on screen (sim/tag/): everybody who plays, with jam over who is caught, 3-2-1, and for one in jam a big
	// 🫐, which runs after the nearest clean one. No text and no time.
	let {
		where,
		tool
	}: {
		where: (mark: string) => [number, number] | null;
		tool: ReturnType<typeof createTagTool>;
	} = $props();

	const tag = $derived(view.tag!);
	let chased = $state(false); // the child knows how: the hand goes
	$effect(() => {
		if (tag.runs) chased = true;
	});
</script>

{#snippet face(id: string, avatar: { look: number; color: number } | null)}
	{#if avatar && id !== me}
		<Face {...avatar} size={60} />
	{:else}
		<img src={view.thumbs[avatar ? 'me' : `robot.${id}`]} alt="" />
	{/if}
{/snippet}

{#if tag.jam && tag.step !== 'over'}<div class="jam"></div>{/if}

<div class="strip" data-testid="tag" data-step={tag.step}>
	{#each tag.mates as { id, jam, avatar } (id)}
		<span
			class={{ mate: true, clean: !jam, won: tag.step === 'over' && !jam }}
			data-testid="tag-{id}"
			data-jam={jam}
		>
			{@render face(id, avatar)}
			{#if jam}<img class="over" src={view.thumbs.jam} alt="" />{/if}
		</span>
	{/each}
</div>

{#if tag.step === 'count'}
	{#key tag.left}<div class="count">{tag.left || ''}</div>{/key}
{:else if tag.step === 'over'}
	<div class="end" data-testid="tag-over">
		<div class="cup">🎉🫐🎉</div>
		{#if view.door !== 'in'}
			<button
				class="again"
				data-testid="tag-again"
				data-say="ui.again"
				aria-label={et.ui.again}
				title={et.ui.again}
				onclick={tool.start}
			>
				🔁
			</button>
		{/if}
	</div>
{:else if tag.jam}
	{#if !chased}<Hand marks={['tag']} {where} />{/if}
	<button
		class={{ chase: true, calls: !chased, on: tag.runs }}
		data-testid="tag-chase"
		data-say="ui.chase"
		aria-label={et.ui.chase}
		title={et.ui.chase}
		onclick={() => tool.chase()}
	>
		🫐
	</button>
{/if}

{#if tag.mine}
	<button
		class="leave"
		data-testid="tag-leave"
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
		gap: 8px;
		padding: 6px 12px;
		border-radius: 24px;
		background: rgb(255 255 255 / 0.85);
		pointer-events: none;
	}
	.mate {
		position: relative;
		width: 60px;
		height: 60px;
	}
	.mate :global(img) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.mate .over {
		top: 22%;
		height: 78%;
		opacity: 0.85;
	}
	.clean {
		border-radius: 18px;
		background: rgb(155 225 93 / 0.7);
	}
	.won {
		animation: bounce 0.35s ease-out infinite alternate;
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
	.chase {
		position: fixed;
		right: max(150px, calc(env(safe-area-inset-right) + 150px)); /* left of the jump button */
		bottom: max(28px, env(safe-area-inset-bottom));
		width: 124px;
		height: 124px;
		border-radius: 50%;
		background: rgb(196 142 240 / 0.95);
		font-size: 72px;
		z-index: 3; /* over what a robot says */
	}
	.calls {
		animation: call 0.7s ease-in-out infinite alternate;
	}
	@keyframes call {
		to {
			box-shadow: 0 0 0 14px rgb(180 92 240 / 0.55);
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
		.mate {
			width: 38px;
			height: 38px;
		}
		.chase {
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
	/* Jam at the edges of the screen: this player is in a coat of it. */
	.jam {
		position: fixed;
		inset: 0;
		background: radial-gradient(ellipse at center, transparent 65%, rgb(139 63 199 / 0.6));
		pointer-events: none;
	}
</style>
