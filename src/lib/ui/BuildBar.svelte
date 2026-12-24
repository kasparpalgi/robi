<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { palette } from '#lib/render/palette.ts';
	import { MATERIAL_ICONS } from './pictures.ts';

	const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
	const pick = (patch: Partial<Pick<typeof view, 'color' | 'material'>>) => {
		Object.assign(view, patch);
		view.tool = 'build';
	};
</script>

<div class="bar">
	<div class="colors">
		{#each palette.blocks as c, i (i)}
			<button
				data-testid="swatch-{i}"
				class={{ sel: view.tool === 'build' && view.color === i }}
				style:background={css(c)}
				aria-label={et.colors[i]}
				data-say="colors.{i}"
				onclick={() => pick({ color: i })}
			></button>
		{/each}
	</div>
	<div class="row">
		{#each et.materials as name, m (m)}
			<button
				data-testid="material-{m}"
				class={{ sel: view.tool === 'build' && view.material === m }}
				aria-label={name}
				data-say="materials.{m}"
				title={name}
				onclick={() => pick({ material: m })}
			>
				{MATERIAL_ICONS[m]}
			</button>
		{/each}
		<button
			data-testid="eraser"
			class={{ sel: view.tool === 'erase' }}
			aria-label={et.ui.erase}
			data-say="ui.erase"
			title={et.ui.erase}
			onclick={() => (view.tool = 'erase')}
		>
			🧽
		</button>
	</div>
</div>

<style>
	.bar {
		position: fixed;
		top: 16px;
		right: max(116px, calc(env(safe-area-inset-right) + 100px));
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.6);
		display: flex;
		flex-direction: column;
		gap: 8px;
		z-index: 1;
	}
	.colors {
		display: grid;
		grid-template-columns: repeat(4, 72px);
		gap: 8px;
	}
	.row {
		display: flex;
		gap: 8px;
	}
	button {
		width: 72px;
		height: 72px;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 36px;
		line-height: 1;
		touch-action: manipulation;
		transition: transform 0.15s;
	}
	.sel {
		border-color: #444;
		transform: scale(1.15);
		animation: bounce 0.35s;
	}
	@keyframes bounce {
		50% {
			transform: scale(1.3);
		}
	}
</style>
