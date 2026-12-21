<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { createTalk } from '#lib/input/talk.ts';
	import { sentenceOf } from '#lib/sim/robots/menu.ts';
	import HoldToTalk from './HoldToTalk.svelte';

	// 🎤 Räägi, only when the parent has turned voice input on. What was heard fills the command builder:
	// the pictures, the sentence read aloud, and ✔ or ✖.
	let busy = $state(false);

	const empty = { robot: null, job: null, thing: null, near: null, params: {} };
	const talk = createTalk({
		show(order) {
			closePanels();
			view.order = { ...order, near: null };
			voice.say(sentenceOf(order));
			voice.say('kopp.gotIt', 'kopp', true);
		},
		say: (line, who) => voice.say(line, who, true),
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

{#if view.mic && !view.intro && !view.ending && !view.placing}
	<div>
		<HoldToTalk {heard} {busy} failed={() => voice.say('kopp.noMic', 'kopp', true)} />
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
