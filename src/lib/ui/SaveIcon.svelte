<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
</script>

<!-- A small cloud that pulses while the world is saved. No text: the child needs none. -->
<div class={['cloud', { saving: view.saving }]} data-testid="save-icon" aria-hidden="true">☁️</div>

<style>
	.cloud {
		position: fixed;
		left: max(16px, env(safe-area-inset-left));
		top: 108px; /* under the robots */
		font-size: 28px;
		opacity: 0;
		transition: opacity 0.3s;
		pointer-events: none;
	}
	.saving {
		opacity: 0.9;
		animation: pulse 0.8s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			transform: scale(1.25);
		}
	}
</style>
