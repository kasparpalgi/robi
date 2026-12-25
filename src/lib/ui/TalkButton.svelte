<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { closePanels, islandWaits, view } from '#lib/game.svelte.ts';
	import { createTalk } from '#lib/input/talk.ts';
	import type { RobotId } from '#lib/shared/save.ts';
	import HoldToTalk from './HoldToTalk.svelte';

	// 🎤 Räägi, only when the parent has turned voice input on. `ask` (input/wish.ts) answers what was
	// heard: an order read back in pictures, a see-through build, or words.
	let { ask }: { ask: (text: string, robot?: RobotId) => Promise<string | null> } = $props();
	let busy = $state(false);

	const empty = { robot: null, job: null, thing: null, near: null, params: {} };
	const talk = createTalk({
		ask: (text) => ask(text, view.wish ?? undefined),
		say: (line) => voice.say(line, 'kopp', true),
		pictures() {
			closePanels();
			view.order = { ...empty };
		},
		fetch: (...args) => fetch(...args)
	});
	async function heard(wav: Blob | null) {
		busy = true;
		await talk(wav);
		busy = false;
	}
</script>

{#if view.mic && !view.intro && !view.ending && !view.placing && !view.race && !view.find && !view.hands && !islandWaits() && !view.making}
	<div>
		<HoldToTalk
			{heard}
			{busy}
			bind:on={view.hearing}
			failed={() => voice.say('kopp.noMic', 'kopp', true)}
		/>
	</div>
{/if}

<style>
	div {
		position: fixed;
		right: max(148px, calc(env(safe-area-inset-right) + 148px)); /* left of the jump button */
		bottom: max(28px, env(safe-area-inset-bottom));
		z-index: 2;
	}
</style>
