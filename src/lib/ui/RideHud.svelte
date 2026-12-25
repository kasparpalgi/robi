<script lang="ts">
	import { et } from '#lib/i18n/et.ts';

	// In a car or a boat (sim/drive/): 🚪 gets out. A tap or the keys drive.
	let { out }: { out: () => void } = $props();
</script>

<button
	data-testid="ride-out"
	data-say="ui.getOut"
	aria-label={et.ui.getOut}
	title={et.ui.getOut}
	onclick={out}
>
	🚪
</button>

<style>
	button {
		position: fixed;
		right: max(256px, calc(env(safe-area-inset-right) + 256px)); /* above 💦 (QuestHud.svelte) */
		bottom: calc(max(28px, env(safe-area-inset-bottom)) + 124px);
		width: 112px;
		height: 112px;
		border-radius: 50%;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 214 153 / 0.9);
		font-size: 56px;
		line-height: 1;
		touch-action: manipulation;
		z-index: 3; /* over what a robot says */
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	@media (max-height: 500px) {
		button {
			width: 92px;
			height: 92px;
			font-size: 46px;
		}
	}
</style>
