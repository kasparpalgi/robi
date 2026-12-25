<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { MakerTool } from '#lib/input/makerTool.ts';
	import HoldToTalk from './HoldToTalk.svelte';

	// 🛠️: the talk with Kopp about the game itself, for an older child who reads. Spoken (🎤) or typed. A task that Kopp
	// offers waits for ✔ or ✖, and those already asked for are at the bottom: being made, ready, or waiting for a grown-up.
	let { tool }: { tool: MakerTool } = $props();

	const making = $derived(view.making!);
	const ICONS = { waiting: '⏳', done: '✅', blocked: '🙋' };
	let text = $state('');
	let talk: HTMLElement;
	$effect(() => {
		if (making.said.length || making.offer) talk.scrollTop = talk.scrollHeight;
	});

	function send(e: SubmitEvent) {
		e.preventDefault();
		if (!text.trim() || making.busy) return;
		void tool.ask(text.trim());
		text = '';
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && closePanels()} />

<div class="card" data-testid="maker-card">
	<header>
		<img src={view.thumbs['robot.kopp']} alt="" width="72" height="72" />
		<h2>{et.ui.maker}</h2>
		<button data-testid="maker-close" aria-label={et.ui.close} onclick={closePanels}>✖️</button>
	</header>
	<div class="talk" bind:this={talk}>
		{#each making.said as { by, text }, i (i)}<p class={by}>{text}</p>{/each}
		{#if making.busy}<p class="kopp">💭</p>{/if}
		{#if making.offer}
			<div class="offer" data-testid="maker-offer">
				<b>🛠️ {making.offer.title}</b>
				<button class="yes" data-testid="maker-yes" aria-label={et.ui.yes} onclick={tool.yes}>
					✔️
				</button>
				<button data-testid="maker-no" aria-label={et.ui.no} onclick={tool.no}>✖️</button>
			</div>
		{/if}
	</div>
	<form onsubmit={send}>
		{#if view.mic}
			<HoldToTalk
				heard={tool.heard}
				busy={making.busy}
				bind:on={view.hearing}
				failed={() => voice.say('kopp.noMic', 'kopp', true)}
			/>
		{/if}
		<input
			data-testid="maker-text"
			bind:value={text}
			maxlength="300"
			placeholder={et.ui.typeIt}
			aria-label={et.ui.typeIt}
			autocomplete="off"
		/>
		<button data-testid="maker-send" aria-label={et.ui.talk} disabled={making.busy}>➤</button>
	</form>
	{#if making.asked.length}
		<ul data-testid="maker-asked">
			{#each making.asked as { title, state }, i (i)}<li>{ICONS[state]} {title}</li>{/each}
		</ul>
	{/if}
</div>

<style>
	.card {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		width: min(560px, calc(100vw - 130px));
		max-height: calc(100dvh - 32px);
		box-sizing: border-box;
		padding: 16px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.92);
		display: flex;
		flex-direction: column;
		gap: 12px;
		font:
			500 18px/1.35 system-ui,
			sans-serif;
		color: #3b3b4f;
		z-index: 3;
	}
	header,
	form,
	.offer {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	h2,
	b {
		flex: 1;
		margin: 0;
		font-size: 24px;
	}
	b {
		font-size: 18px;
	}
	.talk {
		display: flex;
		flex-direction: column;
		gap: 8px;
		overflow-y: auto;
	}
	p {
		margin: 0;
		padding: 10px 14px;
		border-radius: 18px;
		max-width: 85%;
	}
	.kopp {
		align-self: start;
		background: #ffefb0;
	}
	.child {
		align-self: end;
		background: #d6ecff;
	}
	.offer {
		padding: 12px;
		border: 4px solid #ffb870;
		border-radius: 20px;
	}
	button {
		width: 64px;
		height: 64px;
		flex: none;
		border: 3px solid #e8e8ef;
		border-radius: 20px;
		background: #fff;
		font-size: 26px;
		touch-action: manipulation;
	}
	.yes {
		background: #bdf0bd;
	}
	input {
		flex: 1;
		min-width: 0;
		height: 64px;
		box-sizing: border-box;
		padding: 0 16px;
		border: 3px solid #e8e8ef;
		border-radius: 20px;
		font: inherit;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 16px;
	}
</style>
