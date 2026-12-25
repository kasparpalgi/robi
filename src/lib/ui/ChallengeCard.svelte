<script lang="ts">
	import { closePanels, view, type Shown } from '#lib/game.svelte.ts';
	import { FriendKind } from '#lib/shared/save.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { RaceKind } from '#lib/shared/save.ts';
	import type { Game } from '#lib/shared/together.ts';
	import { GAMES, KINDS } from '#lib/sim/races/index.ts';
	import Stars from './Stars.svelte';

	// 🏆: a picture of every race and the stars won in it, so the child sees what is left. The first tap on
	// a picture says what to do there, and ▶ starts it. How hard it is, the parent chooses at /vanem.
	// When another computer has the game open too, the race can be against the friend there.
	// So can "Loe ja leia", which needs two. The adventure with the animals in jam (sim/quest/) comes first, with the friends
	// it has brought so far, and 🎩 has the hats that its stars open. Then football (sim/match/) and tag (sim/tag/), which everybody on the island plays too.
	let {
		choose,
		start,
		quest,
		match,
		tag,
		hats
	}: {
		choose: (kind: Shown) => void;
		start: (kind: Game) => void;
		quest: () => void;
		match: () => void;
		tag: () => void;
		hats: () => void;
	} = $props();

	const mayBegin = $derived(view.door !== 'in'); // on the child's island, the child begins the adventure, football and tag
	const adventure = $derived(view.challenge?.kind === 'quest');
	const football = $derived(view.challenge?.kind === 'match');
	const catching = $derived(view.challenge?.kind === 'tag');
	const HOW: Record<RaceKind, string> = {
		tower: '🧱➜🦘➜🗼',
		carrots: '🏃➜🥕➜🥕',
		chest: '🚦➜🪙➜🏠',
		boat: '🚤➜📦➜🐕'
	};
</script>

<div
	class={{ card: true, row: view.others }}
	style:--n={KINDS.length + 3 * Number(mayBegin) + Number(view.others > 0)}
	data-testid="challenge"
>
	<div class="cards">
		{#if view.others}
			<div class="against">
				{#each ['robot', 'friend'] as const as who (who)}
					<button
						class={{ on: view.rival === who }}
						data-testid="against-{who}"
						data-say="ui.{who}"
						aria-label={et.ui[who]}
						title={et.ui[who]}
						onclick={() => (view.rival = who)}
					>
						{who === 'robot' ? '🤖' : '🧑‍🤝‍🧑'}
					</button>
				{/each}
				{#if view.rival === 'friend'}<Stars />{/if}
			</div>
		{/if}
		{#if mayBegin}
			<button
				class={{ race: true, on: adventure }}
				data-testid="quest-card"
				aria-label={et.ui.quest}
				data-read="ui.quest"
				title={et.ui.quest}
				onclick={() => (adventure ? quest() : choose('quest'))}
			>
				<span class="picture">
					{#if view.thumbs.quest}<img class="goal" src={view.thumbs.quest} alt="" />{/if}
					{#if adventure}<span class="play" data-testid="quest-start">▶️</span>{/if}
				</span>
				<span class="how">🫐➜💦➜🐻</span>
				<span class="friends" data-friends={view.album.friends.length}>
					{#each FriendKind.options as kind (kind)}
						<img
							class={{ left: !view.album.friends.includes(kind) }}
							src={view.thumbs[`friend.${kind}`]}
							alt=""
						/>
					{/each}
				</span>
			</button>
			<button
				class={{ race: true, on: football }}
				data-testid="match-card"
				aria-label={et.ui.match}
				data-read="ui.match"
				title={et.ui.match}
				onclick={() => (football ? match() : choose('match'))}
			>
				<span class="picture">
					{#if view.thumbs.match}<img class="goal" src={view.thumbs.match} alt="" />{/if}
					{#if football}<span class="play" data-testid="match-start">▶️</span>{/if}
				</span>
				<span class="how">🏃➜⚽➜🥅</span>
				<span class="stars">⚽⚽⚽</span>
			</button>
			<button
				class={{ race: true, on: catching }}
				data-testid="tag-card"
				aria-label={et.ui.tag}
				data-read="ui.tag"
				title={et.ui.tag}
				onclick={() => (catching ? tag() : choose('tag'))}
			>
				<span class="picture">
					{#if view.thumbs.tag}<img class="goal" src={view.thumbs.tag} alt="" />{/if}
					{#if catching}<span class="play" data-testid="tag-start">▶️</span>{/if}
				</span>
				<span class="how">🫐➜🏃➜🫐</span>
				<span class="stars">
					{#each [1, 2, 3] as star (star)}
						<i class={{ left: star > (view.challenge?.won.tag ?? 0) }}>⭐</i>
					{/each}
				</span>
			</button>
		{/if}
		{#each KINDS as kind (kind)}
			{const on = $derived(view.challenge?.kind === kind)}
			{const won = $derived(view.challenge?.won[kind] ?? 0)}
			<button
				class={{ race: true, on }}
				data-testid="race-{kind}"
				data-won={won}
				aria-label={et.races[kind]}
				data-read="races.{kind}"
				title={et.races[kind]}
				onclick={() => (on ? start(kind) : choose(kind))}
			>
				<span class="picture">
					{#if view.thumbs[`race.${kind}`]}
						<img class="goal" src={view.thumbs[`race.${kind}`]} alt="" />
					{/if}
					<img class="rival" src={view.thumbs[`robot.${GAMES[kind].rival}`]} alt="" />
					{#if on}<span class="play" data-testid="race-start">▶️</span>{/if}
				</span>
				<span class="how">{HOW[kind]}</span>
				<span class="stars">
					{#each [1, 2, 3] as star (star)}<i class={{ left: star > won }}>⭐</i>{/each}
				</span>
			</button>
		{/each}
		{#if view.others}
			{const on = $derived(view.challenge?.kind === 'find')}
			<button
				class={{ race: true, on }}
				data-testid="find-card"
				aria-label={et.ui.find}
				data-read="ui.find"
				title={et.ui.find}
				onclick={() => (on ? start('find') : choose('find'))}
			>
				<span class="picture two">
					🔤🔎
					{#if on}<span class="play">▶️</span>{/if}
				</span>
				<span class="how">👀➜🗣️➜🔎</span>
				<span class="stars">🧑‍🤝‍🧑</span>
			</button>
		{/if}
	</div>
	<div class="side">
		<button
			class="close"
			data-testid="hats-button"
			data-say="ui.hats"
			aria-label={et.ui.hats}
			title={et.ui.hats}
			onclick={hats}
		>
			🎩
		</button>
		<button
			class="close"
			data-testid="challenge-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			onclick={closePanels}
		>
			✖️
		</button>
	</div>
</div>

<style>
	.card {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		max-width: calc(100vw - 130px);
		max-height: calc(100vh - 124px); /* a phone on its side: the rest is a swipe away */
		overflow-y: auto;
		box-sizing: border-box;
		/* As big as lets every race and ✖ stand in one row. */
		--picture: max(
			64px,
			min(250px, (100vw - 238px) / var(--n) - 36px, 100vh - 250px - var(--row, 0px))
		);
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.85);
		display: flex;
		gap: 12px;
		z-index: 1;
	}
	.cards {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}
	.row {
		--row: 84px;
	}
	.against {
		flex-basis: 100%;
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.against > button {
		width: 84px;
		height: 72px;
		font-size: 40px;
	}
	button {
		border-radius: 20px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		line-height: 1;
		touch-action: manipulation;
	}
	.race {
		padding: 8px;
		display: grid;
		justify-items: center;
		gap: 8px;
	}
	.on {
		border-color: #ffb870;
	}
	.picture {
		position: relative;
		width: var(--picture);
		aspect-ratio: 1;
		border-radius: 14px;
		background: linear-gradient(#bfe3fa, #eaf6ff);
	}
	.two {
		display: grid;
		place-items: center;
		font-size: min(84px, 7vw);
	}
	.goal {
		width: 100%;
	}
	.rival {
		position: absolute;
		top: 4px;
		right: 4px;
		width: 28%;
	}
	.play {
		position: absolute;
		right: 6px;
		bottom: 6px;
		font-size: min(56px, 6vw);
		animation: call 0.7s ease-in-out infinite alternate;
	}
	@keyframes call {
		to {
			scale: 1.15;
		}
	}
	.how {
		font-size: min(22px, calc(var(--picture) / 6));
		white-space: nowrap;
	}
	.stars {
		font-size: min(30px, calc(var(--picture) / 4));
	}
	.friends {
		width: var(--picture);
		height: min(36px, calc(var(--picture) / 3));
		display: flex;
	}
	.friends img {
		width: calc(100% / 7);
		object-fit: contain;
	}
	i {
		font-style: normal;
	}
	.left {
		filter: grayscale(1);
		opacity: 0.3;
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	.side {
		position: sticky; /* ✖ stays, however many cards there are */
		top: 0;
		align-self: start;
		display: grid;
		align-content: start;
		gap: 12px;
	}
	.close {
		width: 72px;
		height: 72px;
		font-size: 30px;
	}
</style>
