<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { et } from '#lib/i18n/et.ts';
	import { blueprints } from '#lib/sim/blueprints/index.ts';
	import { apply } from '#lib/sim/commands.ts';
	import { cellOf } from '#lib/sim/path.ts';
	import { findSite } from '#lib/sim/robots/site.ts';
	import type { World } from '#lib/sim/world.ts';

	// `?debug`: gives Kopp a build in front of the avatar, until the command builder exists (task 012).
	// `forward`: where the camera looks, so the build goes up in view.
	let { world, forward }: { world: World; forward: () => [number, number] } = $props();

	function order(blueprint: string) {
		const [x, y, z] = cellOf(world.player.pos);
		const [fx, fz] = forward();
		const at = findSite(world, blueprint, {}, [x + Math.round(fx * 6), y, z + Math.round(fz * 6)]);
		if (!at) return voice.say('kopp.noRoom');
		const task = { cap: 'build', args: { blueprint, params: {}, at } };
		const done = apply(world, { t: 'assignTask', robot: 'kopp', task });
		if (!done.ok) voice.say(done.reason === 'noRoom' ? 'kopp.noRoom' : 'kopp.failed');
	}
</script>

<div class="debug">
	{#each Object.keys(blueprints) as id (id)}
		<button data-testid="debug-{id}" onclick={() => order(id)}>
			{et.things[id as keyof typeof et.things]}
		</button>
	{/each}
</div>

<style>
	.debug {
		position: fixed;
		left: 12px;
		bottom: 12px;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		max-width: 360px;
	}
	button {
		padding: 6px 10px;
		border-radius: 10px;
		border: 2px solid white;
		background: rgb(255 255 255 / 0.7);
		font: 14px system-ui;
	}
</style>
