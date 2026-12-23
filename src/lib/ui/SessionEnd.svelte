<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { bank } from '#lib/i18n/bank.ts';

	// Time is up (doc/plan/02-child-experience.md › The end of a session): the robots are home and the
	// world is saved. Pictures of today's builds, and Kopp says good night. No numbers, no "come
	// back tomorrow", and no buttons: only the parent's gear stays.
	let { photos }: { photos: string[] } = $props();

	const line = bank['kopp.goodnight'];
	$effect(() => voice.say('kopp.goodnight'));
</script>

<div class="over" data-testid="session-end" role="alert">
	{#if photos.length}
		<div class="photos">
			{#each photos as src, i (i)}
				<img {src} alt="" data-testid="photo" style:animation-delay="{i * 0.6}s" />
			{/each}
		</div>
	{:else}
		<div class="moon">🌙</div>
	{/if}
	<p><span class="icons">{line.icons}</span>{line.text}</p>
</div>

<style>
	.over {
		position: fixed;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 24px;
		padding: 24px;
		background: linear-gradient(#1b2550, #4a5a94 70%, #ffb48a);
		color: #fff;
		font:
			600 var(--text, 22px) system-ui,
			sans-serif;
		z-index: 10;
	}
	.photos {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 18px;
		max-width: 1000px;
	}
	img {
		width: min(300px, 40vw);
		aspect-ratio: 4 / 3;
		border: 8px solid #fff;
		border-radius: 12px;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.35);
		animation: in 0.6s ease-out backwards;
	}
	img:nth-child(odd) {
		rotate: -2deg;
	}
	img:nth-child(even) {
		rotate: 2deg;
	}
	@keyframes in {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
	.moon {
		font-size: 160px;
	}
	.icons {
		margin-right: 12px;
		font-size: 40px;
		vertical-align: middle;
	}
</style>
