<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { needsHelp, type WriteTool } from '#lib/input/writeTool.ts';
	import { ABC, WORDS, canType } from '#lib/shared/writing.ts';

	// Writing: the picture of the word and its letters (or the child's own word and ✔), and the letters to tap,
	// in the order of the alphabet. The keys on the table join in once the letters are really known (`canType`).
	let { tool }: { tool: WriteTool } = $props();

	const writing = $derived(view.writing!);
	const next = $derived(writing.slots.indexOf(''));
	const glows = $derived(needsHelp(writing.misses) ? writing.word?.[next] : undefined);
	let keyboard: HTMLElement;

	function press(letter: string) {
		if (tool.press(letter)) return;
		const wobble = { rotate: ['0deg', '-12deg', '12deg', '-8deg', '0deg'] };
		keyboard.querySelector(`[data-key="${letter}"]`)?.animate(wobble, 350);
	}

	function keydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
		e.preventDefault(); // Enter and Space must not press the button that was tapped last
		if (e.key === 'Escape') return closePanels();
		if (e.repeat || !canType(view.learning ?? {})) return;
		const letter = e.key.toUpperCase();
		if (e.key === 'Enter') tool.done();
		else if (e.key === 'Backspace') tool.erase();
		else if (ABC.includes(letter)) press(letter);
	}
</script>

<svelte:window onkeydown={keydown} />

<div class="card" data-testid="writing-card">
	<div class="row">
		{#if writing.word}
			{const picture = $derived(view.thumbs[WORDS[writing.word].picture])}
			<button
				class="picture"
				data-testid="writing-picture"
				aria-label={et.ui.listen}
				onclick={tool.sound}
			>
				{#if picture}<img src={picture} alt="" />{/if}
				<span>🔊</span>
			</button>
		{:else}
			<span class="icon">⌨️</span>
		{/if}
		<div class={{ word: true, done: writing.done }} data-testid="writing-word">
			{#each writing.slots as letter, i (i)}
				<span class={{ slot: true, next: i === next }}>
					{#if letter}<b>{letter}</b>{/if}
				</span>
			{/each}
			{#if !writing.word}<span class="slot next"></span>{/if}
		</div>
		{#if !writing.word}
			<button
				data-testid="writing-erase"
				data-say="ui.erase"
				aria-label={et.ui.erase}
				title={et.ui.erase}
				disabled={!writing.slots.length}
				onclick={tool.erase}
			>
				⌫
			</button>
			<button
				class="go"
				data-testid="writing-ok"
				data-say="ui.yes"
				aria-label={et.ui.yes}
				title={et.ui.yes}
				disabled={!writing.slots.length}
				onclick={tool.done}
			>
				✔
			</button>
		{/if}
		<button
			data-testid="writing-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			title={et.ui.close}
			onclick={closePanels}
		>
			✖️
		</button>
	</div>
	<div class="keys" bind:this={keyboard}>
		{#each writing.keys as letter (letter)}
			<button
				class={{ key: true, it: letter === glows }}
				data-key={letter}
				data-testid="key-{letter}"
				onclick={() => press(letter)}
			>
				{letter}
			</button>
		{/each}
	</div>
</div>

<style>
	.card {
		--size: min(72px, 9.5vw, 15vh);
		position: fixed;
		top: 16px;
		left: 50%;
		transform: translateX(-50%);
		width: max-content;
		max-width: calc(100vw - 32px);
		padding: 14px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.85);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		z-index: 2;
	}
	.row {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 8px;
	}
	button {
		flex: none;
		width: var(--size);
		height: var(--size);
		padding: 0;
		border-radius: 20px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		color: #3b3b4f;
		font-size: calc(var(--size) * 0.45);
		line-height: 1;
		touch-action: manipulation;
	}
	button:disabled {
		opacity: 0.4;
	}
	.icon {
		font-size: calc(var(--size) * 0.7);
	}
	.picture {
		position: relative;
		width: calc(var(--size) * 1.5);
		height: calc(var(--size) * 1.5);
	}
	.picture img {
		width: 100%;
		height: 100%;
	}
	.picture span {
		position: absolute;
		right: 0;
		bottom: 0;
	}
	.word {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px;
	}
	.slot {
		width: calc(var(--size) * 0.72);
		height: calc(var(--size) * 0.95);
		border-bottom: 6px solid #b9b9c9;
		text-align: center;
	}
	.next {
		border-color: #ff9a3c;
	}
	b {
		display: inline-block;
		color: #3b3b4f;
		font:
			800 calc(var(--size) * 0.75) / 1.1 system-ui,
			sans-serif;
		animation: grow 0.5s ease-out;
	}
	.done b {
		color: #c2410c;
	}
	.go {
		background: #5fc46a;
		color: white;
	}
	.keys {
		width: calc(var(--size) * 8 + 56px);
		max-width: 100%;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
	}
	.key {
		border-color: #7cc3e6;
		background: #fffdf6;
		font-weight: 800;
		font-size: calc(var(--size) * 0.6);
	}
	.key:active {
		background: rgb(255 184 112 / 0.9);
	}
	.it {
		border-color: #ffc400;
		animation: glow 0.45s ease-in-out infinite alternate;
	}
	@keyframes grow {
		from {
			scale: 1.9;
			color: #c2410c;
		}
	}
	@keyframes glow {
		to {
			box-shadow: 0 0 30px 12px #ffe066;
		}
	}
</style>
