<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createGarageTool } from '#lib/input/garageTool.ts';
	import { palette } from '#lib/render/palette.ts';
	import { renderCars } from '#lib/render/thumbnails.ts';
	import { CAR_COLORS, CarKind, RoadKind, STARS } from '#lib/shared/garage.ts';

	// Before the rally: a car, its colour, the road, and 👻 when there is a best run to drive against. ▶️ starts.
	// To a friend's invitation one brings a car: the road is the friend's.
	let { tool, start }: { tool: ReturnType<typeof createGarageTool>; start: () => void } = $props();

	const ICONS: Record<RoadKind, string> = { forest: '🍂', snow: '❄️', desert: '🌵' };
	const garage = $derived(view.garage!);
	const color = $derived(garage.car.color);
	const pictures = $derived(renderCars(color));
	const css = (i: number) => `#${palette.blocks[i].toString(16).padStart(6, '0')}`;
</script>

<div class="card" data-testid="garage">
	<div class="rows">
		<div class="row">
			{#each CarKind.options as kind (kind)}
				{const open = $derived(garage.stars >= STARS[kind])}
				<button
					class={{ car: true, on: garage.car.kind === kind, shut: !open }}
					data-testid="car-{kind}"
					data-open={open}
					aria-label={et.cars[kind]}
					data-read="cars.{kind}"
					title={et.cars[kind]}
					onclick={() => tool.choose({ car: { kind, color } }, `cars.${kind}`)}
				>
					<img src={pictures[kind]} alt="" />
					{#if !open}<span>⭐ {STARS[kind]}</span>{/if}
				</button>
			{/each}
		</div>
		<div class="row">
			{#each CAR_COLORS as i (i)}
				<button
					class={{ color: true, on: color === i }}
					style:background={css(i)}
					data-testid="car-color-{i}"
					aria-label={et.colors[i]}
					data-read="colors.{i}"
					title={et.colors[i]}
					onclick={() => tool.choose({ car: { ...garage.car, color: i } }, `colors.${i}`)}
				></button>
			{/each}
		</div>
		<div class="row">
			{#each view.invite ? [] : RoadKind.options as road (road)}
				<button
					class={{ road: true, on: garage.road === road, [road]: true }}
					data-testid="road-{road}"
					aria-label={et.roads[road]}
					data-read="roads.{road}"
					title={et.roads[road]}
					onclick={() => tool.choose({ road }, `roads.${road}`)}
				>
					{ICONS[road]}
				</button>
			{/each}
			{#if garage.runs.includes(garage.road) && view.rival === 'robot' && !view.invite}
				<button
					class={{ road: true, on: garage.ghost, off: !garage.ghost }}
					data-testid="garage-ghost"
					aria-pressed={garage.ghost}
					aria-label={et.ui.ghost}
					data-read="ui.ghost"
					title={et.ui.ghost}
					onclick={() => tool.choose({ ghost: !garage.ghost }, 'ui.ghost')}
				>
					👻
				</button>
			{/if}
		</div>
	</div>
	<div class="side">
		<button
			class="close"
			data-testid="garage-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			onclick={closePanels}
		>
			✖️
		</button>
		<button
			class="go"
			data-testid="garage-start"
			data-say="ui.start"
			aria-label={et.ui.start}
			title={et.ui.start}
			onclick={start}
		>
			▶️
		</button>
	</div>
</div>

<style>
	.card {
		/* All three rows fit on a phone on its side. */
		--car: min(150px, 25vh, (100vw - 330px) / 5);
		--small: min(72px, 17vh);
		position: fixed;
		top: min(108px, 12vh);
		left: max(16px, env(safe-area-inset-left));
		max-width: calc(100vw - 32px);
		max-height: 84vh;
		overflow-y: auto;
		box-sizing: border-box;
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.9);
		display: flex;
		gap: 16px;
		z-index: 1;
	}
	.rows {
		display: grid;
		gap: 12px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	button {
		position: relative;
		padding: 0;
		border-radius: 22px;
		border: 5px solid rgb(255 255 255 / 0.95);
		background: linear-gradient(#bfe3fa, #eaf6ff);
		line-height: 1;
		touch-action: manipulation;
	}
	.car {
		width: var(--car);
		aspect-ratio: 1;
	}
	img {
		width: 100%;
	}
	.shut img {
		filter: grayscale(1) brightness(0.6);
		opacity: 0.45;
	}
	span {
		position: absolute;
		inset: auto 0 6px;
		color: #3b3b4f;
		font:
			700 20px system-ui,
			sans-serif;
	}
	.color {
		width: var(--small);
		height: var(--small);
		border-radius: 50%;
	}
	.road {
		width: calc(var(--small) * 1.7);
		height: calc(var(--small) * 1.2);
		font-size: calc(var(--small) * 0.75);
	}
	.forest {
		background: linear-gradient(#ffd9a0, #9fd488);
	}
	.snow {
		background: linear-gradient(#a9d3f5, #fff);
	}
	.desert {
		background: linear-gradient(#2b3768, #e0a767);
	}
	.off {
		filter: grayscale(0.6);
		opacity: 0.6;
	}
	.on {
		border-color: #ff9a3d;
		box-shadow: 0 0 0 3px #ff9a3d;
	}
	.side {
		position: sticky;
		top: 0;
		display: grid;
		align-content: space-between;
		justify-items: end;
		gap: 12px;
	}
	.close {
		width: 72px;
		height: 72px;
		font-size: 30px;
	}
	.go {
		width: 116px;
		height: 116px;
		border-radius: 34px;
		background: rgb(255 223 107 / 0.95);
		font-size: 60px;
	}
	button:active {
		transform: scale(0.95);
	}
</style>
