<script lang="ts">
	import { updated } from '$app/state';
	import { voice } from '#lib/audio/voice.ts';
	import { nothingOpen, view } from '#lib/game.svelte.ts';

	// The server has a newer game (scripts/update.sh). The page of the child who asks for changes opens it by itself, at a
	// quiet moment. So does one that shares its island, because every page there has to run the same rules. Any other
	// child plays on, and gets it the next time.
	let { save }: { save: () => Promise<unknown> } = $props();

	let going = false;
	const quiet = $derived(
		nothingOpen() && !view.intro && !view.quest && !view.speech && !view.running
	); // a row of cards isn't saved
	$effect(() => {
		if (updated.current && quiet && (view.maker || view.others) && !going) void reload();
	});
	async function reload() {
		going = true;
		await voice.saying('kopp.newGame');
		await save();
		location.reload();
	}
</script>
