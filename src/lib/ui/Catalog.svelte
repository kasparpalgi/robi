<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { voiceId } from '#lib/i18n/bank.ts';
	import { et } from '#lib/i18n/et.ts';
	import { CATEGORIES, inCategory } from '#lib/sim/catalog/index.ts';

	const icons = {
		loodus: '🌳',
		talu: '🐔',
		mänguväljak: '🛝',
		sõidukid: '🚗',
		maja: '🏠',
		lõbus: '🎈'
	};

	/** Still in a treasure chest: a dark shape, and Piilu asks for help to find it. */
	const locked = (id: string) => view.locked.includes(id);

	/** Picks an object to place; the panel closes so the world shows. */
	function pick(id: string) {
		view.defId = id;
		view.tool = 'object';
		view.selected = null;
		view.catalog = false;
	}
</script>

<div class="panel" data-testid="catalog">
	<div class="tabs">
		{#each CATEGORIES as c (c)}
			<button
				data-testid="tab-{c}"
				class={{ sel: view.category === c }}
				aria-label={et.categories[c]}
				data-say={voiceId(`categories.${c}`)}
				title={et.categories[c]}
				onclick={() => (view.category = c)}
			>
				{icons[c]}
			</button>
		{/each}
	</div>
	<div class="cards">
		{#each inCategory(view.category) as def (def.id)}
			<button
				data-testid="card-{def.id}"
				data-say={locked(def.id) ? 'piilu.helpLook' : def.voiceId}
				class={{ card: true, locked: locked(def.id) }}
				onclick={() => locked(def.id) || pick(def.id)}
			>
				{#if view.thumbs[def.id]}
					<img src={view.thumbs[def.id]} alt="" width="96" height="96" />
				{:else}
					<span class="wait">…</span>
				{/if}
				<span>{locked(def.id) ? '🎁❓' : def.nameEt}</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.panel {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		width: min(var(--panel, 520px), calc(100vw - 130px));
		max-height: calc(100vh - 32px);
		overflow-y: auto;
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.7);
		display: flex;
		flex-direction: column;
		gap: 10px;
		z-index: 1;
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--card, 132px), 1fr));
		gap: 8px;
	}
	button {
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		touch-action: manipulation;
		transition: transform 0.15s;
	}
	.tabs button {
		width: 72px;
		height: 72px;
		font-size: 36px;
		line-height: 1;
	}
	.card {
		min-height: 136px;
		padding: 6px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		font-size: var(--text, 16px);
		font-weight: 600;
		color: #3b3b4f;
	}
	.locked img {
		filter: brightness(0);
		opacity: 0.3;
	}
	.wait {
		height: 96px;
		line-height: 96px;
		font-size: 36px;
	}
	.sel {
		border-color: #444;
		transform: scale(1.1);
	}
</style>
