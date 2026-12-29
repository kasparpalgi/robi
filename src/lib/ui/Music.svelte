<script lang="ts">
	import { nextSong } from '#lib/audio/music.ts';

	// One song, once, while the child has not chosen who plays. Many browsers allow no sound before the
	// first tap: then a 🎵 hops in the corner, and a tap anywhere starts the song.
	const { src, heard } = nextSong();
	let audio: HTMLAudioElement;
	let blocked = $state(false);

	function play() {
		audio.play().then(
			() => (blocked = false),
			(e) => (blocked = e.name === 'NotAllowedError')
		);
	}
	$effect(() => {
		const mine = audio;
		mine.volume = 0.4; // under the voices
		play();
		return () => mine.pause(); // an <audio> that has left the page would play on
	});
	const tapped = () => blocked && play();
</script>

<svelte:window onpointerup={tapped} onkeydown={tapped} />
<audio
	bind:this={audio}
	{src}
	data-testid="music"
	ontimeupdate={() => audio?.currentTime > 1 && heard()}
></audio>
{#if blocked}<span data-testid="music-waits" aria-hidden="true">🎵</span>{/if}

<style>
	span {
		position: fixed;
		right: 24px;
		top: 16px;
		font-size: 64px;
		pointer-events: none;
		z-index: 11;
		animation: hop 1.2s ease-in-out infinite;
	}
	@keyframes hop {
		50% {
			transform: translateY(-12px) rotate(8deg);
		}
	}
</style>
