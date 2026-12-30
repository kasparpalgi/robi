<script lang="ts">
	import { closePanels, view, type Shown } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { FriendKind, RaceKind } from '#lib/shared/save.ts';
	import type { Game } from '#lib/shared/together.ts';
	import { WASHED } from '#lib/sim/quest/quest.ts';
	import { GAMES, KINDS } from '#lib/sim/races/index.ts';
	import Stars from './Stars.svelte';

	// 🏆: a picture of every race and the stars won in it, so the child sees what is left. The first tap on
	// a picture says what to do there, and ▶ starts it. How hard it is, the parent chooses at /vanem.
	// When another computer has the game open too, the race can be against the friend there, and when two play at this one, against each other.
	// So can rock, paper, scissors (shared/hands.ts), and "Loe ja leia", which needs two. The adventure with the animals in jam (sim/quest/) comes first, with the friends
	// it has brought so far, and 🎩 has the hats that its stars open. Then the second island (sim/voyage/), football (sim/match/)
	// and tag (sim/tag/), which are for everybody on the island too.
	let {
		choose,
		start,
		quest,
		match,
		tag,
		voyage,
		hats
	}: {
		choose: (kind: Shown) => void;
		start: (kind: Game) => void;
		quest: () => void;
		match: () => void;
		tag: () => void;
		voyage: () => void;
		hats: () => void;
	} = $props();

	const RIVALS = { robot: '🤖', mate: '👥', friend: '🧑‍🤝‍🧑' };
	const rivals = $derived(
		(['robot', 'mate', 'friend'] as const).filter(
			(who) => who === 'robot' || (who === 'mate' ? view.pair : view.others)
		)
	);
	const mayBegin = $derived(view.door !== 'in'); // on the child's island, the child begins what everybody plays
	const HOW: Record<RaceKind, string> = {
		tower: '🧱➜🦘➜🗼',
		carrots: '🏃➜🥕➜🥕',
		chest: '🚦➜🪙➜🏠',
		boat: '🚤➜📦➜🐕',
		rally: '🏎️➜💨➜🏁'
	};
	const has = (friend: FriendKind) => view.album.friends.includes(friend);
</script>

{#snippet together(kind: 'quest' | 'voyage' | 'match' | 'tag', how: string, begin: () => void)}
	{const on = $derived(view.challenge?.kind === kind)}
	<button
		class={{ race: true, on }}
		data-testid="{kind}-card"
		aria-label={et.ui[kind]}
		data-read="ui.{kind}"
		title={et.ui[kind]}
		onclick={() => (on ? begin() : choose(kind))}
	>
		<span class="picture">
			{#if view.thumbs[kind]}<img class="goal" src={view.thumbs[kind]} alt="" />{/if}
			{#if on}<span class="play" data-testid="{kind}-start">▶️</span>{/if}
		</span>
		<span class="how">{how}</span>
		{#if kind === 'quest'}
			<span class="friends" data-friends={WASHED.filter(has).length}>
				{#each WASHED as friend (friend)}
					<img class={{ left: !has(friend) }} src={view.thumbs[`friend.${friend}`]} alt="" />
				{/each}
			</span>
		{:else if kind === 'voyage'}
			<span class="friends two-only">
				<img class={{ left: view.locked.includes('snowman') }} src={view.thumbs.snowman} alt="" />
				<img class={{ left: !has('owl') }} src={view.thumbs['friend.owl']} alt="" />
			</span>
		{:else if kind === 'match'}
			<span class="stars">⚽⚽⚽</span>
		{:else}
			<span class="stars">
				{#each [1, 2, 3] as star (star)}
					<i class={{ left: star > (view.challenge?.won.tag ?? 0) }}>⭐</i>
				{/each}
			</span>
		{/if}
	</button>
{/snippet}

{#snippet icons(kind: 'find' | 'hands', picture: string, how: string, who: string)}
	{const on = $derived(view.challenge?.kind === kind)}
	<button
		class={{ race: true, on }}
		data-testid="{kind}-card"
		aria-label={et.ui[kind]}
		data-read="ui.{kind}"
		title={et.ui[kind]}
		onclick={() => (on ? start(kind) : choose(kind))}
	>
		<span class="picture icons">
			{picture}
			{#if on}<span class="play" data-testid="{kind}-start">▶️</span>{/if}
		</span>
		<span class="how">{how}</span>
		<span class="stars">{who}</span>
	</button>
{/snippet}

<div
	class={{ card: true, row: rivals.length > 1 }}
	style:--n={KINDS.length + 1 + 4 * Number(mayBegin) + Number(view.others > 0)}
	data-testid="challenge"
>
	<div class="cards">
		{#if rivals.length > 1}
			<div class="against">
				{#each rivals as who (who)}
					{const name = who === 'mate' ? 'pair' : who}
					<button
						class={{ on: view.rival === who }}
						data-testid="against-{who}"
						data-say="ui.{name}"
						aria-label={et.ui[name]}
						title={et.ui[name]}
						onclick={() => (view.rival = who)}
					>
						{RIVALS[who]}
					</button>
				{/each}
				{#if view.rival !== 'robot'}<Stars />{/if}
			</div>
		{/if}
		{#if mayBegin}
			{@render together('quest', '🫐➜💦➜🐻', quest)}
			{@render together('voyage', '⛵➜❄️➜🔍', voyage)}
			{@render together('match', '🏃➜⚽➜🥅', match)}
			{@render together('tag', '🫐➜🏃➜🫐', tag)}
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
		{@render icons('hands', '✊✋✌️', '✊➜✌️➜✋', view.rival === 'friend' ? '🧑‍🤝‍🧑' : '🤖')}
		{#if view.others}{@render icons('find', '🔤🔎', '👀➜🗣️➜🔎', '🧑‍🤝‍🧑')}{/if}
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
		/* As big as lets every race and ✖ stand in one row, or in two with room for what a robot says below. */
		--wide: 100vw - 238px;
		--high: 100vh - 148px - var(--row, 0px);
		--picture: max(
			64px,
			min(250px, (var(--wide)) / var(--n) - 36px, var(--high) - 102px),
			min(
				250px,
				(var(--wide)) / round(up, var(--n) / 2, 1) - 36px,
				(var(--high) - 182px) / 2 - 102px
			)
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
	.icons {
		display: grid;
		place-items: center;
		font-size: calc(var(--picture) / 4);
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
		font-size: min(56px, calc(var(--picture) / 3));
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
		justify-content: center;
	}
	.friends img {
		width: calc(100% / 7);
		object-fit: contain;
	}
	.two-only img {
		width: 36%;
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
