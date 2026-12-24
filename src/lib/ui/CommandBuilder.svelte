<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { bank } from '#lib/i18n/bank.ts';
	import { et } from '#lib/i18n/et.ts';
	import { MENU, sentenceOf, type JobWord, type Order } from '#lib/sim/robots/menu.ts';
	import type { RobotId } from '#lib/shared/save.ts';
	import PictureCard from './PictureCard.svelte';
	import { JOB_ICONS, pictureOf, thingName } from './pictures.ts';

	// [robot] + [job] + [thing], then the sentence and a big ✔ (doc/plan/02-child-experience.md › The
	// visual command builder). A tap on a word above goes back to that step.
	// 🃏 is for a row of them (RowCard.svelte).
	let { start, row }: { start: (order: Order) => void; row: (robot: RobotId) => void } = $props();

	/** Back to a step: what came after it is forgotten, and so is where an idea wanted it. */
	const back = (to: Partial<typeof order>) =>
		Object.assign(order, { thing: null, near: null, params: {}, ...to });

	const robots = Object.keys(MENU) as RobotId[];
	const order = $derived(view.order!);
	const { robot, job, thing } = $derived(order);
	const jobs = $derived(
		robot
			? (Object.keys(MENU[robot]) as JobWord[]).filter(
					(j) => j !== 'help' || view.helpers.includes(robot)
				)
			: []
	);
	const things = $derived((robot && job && MENU[robot][job]) || []);
	const done = $derived.by((): Order | null =>
		robot && job && (thing || !things.length) ? { robot, job, thing } : null
	);

	/** ✨: anything else, in the child's own words. */
	function wish() {
		const asked = robot;
		closePanels();
		view.wish = asked;
	}

	/** What a tap says: the name, or the whole sentence when the card finishes it. */
	const sayJob = (j: JobWord) =>
		robot && !MENU[robot][j]?.length ? sentenceOf({ robot, job: j, thing: null }) : `jobs.${j}`;
	const sayThing = (t: string) => (robot && job ? sentenceOf({ robot, job, thing: t }) : '');
</script>

<div class="panel" data-testid="builder">
	<div class="words">
		<button
			data-testid="word-robot"
			class={{ now: !robot }}
			onclick={() => back({ robot: null, job: null })}
		>
			{#if robot && view.thumbs[`robot.${robot}`]}
				<img src={view.thumbs[`robot.${robot}`]} alt={et.robots[robot]} width="64" height="64" />
			{:else}
				🤖
			{/if}
		</button>
		<span>+</span>
		<button
			data-testid="word-job"
			class={{ now: robot && !job }}
			disabled={!robot}
			onclick={() => back({ job: null })}
		>
			{job ? JOB_ICONS[job] : '❔'}
		</button>
		{#if !job || things.length}
			<span>+</span>
			<button
				data-testid="word-thing"
				class={{ now: job && !thing }}
				disabled={!job}
				onclick={() => back({})}
			>
				{#if job && thing}
					{const { picture, icon } = $derived(pictureOf(job, thing))}
					{#if picture && view.thumbs[picture]}
						<img src={view.thumbs[picture]} alt={thingName(thing)} width="64" height="64" />
					{:else}
						{icon ?? '…'}
					{/if}
				{:else}
					❔
				{/if}
			</button>
		{/if}
		<button
			class="close"
			data-testid="builder-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			onclick={closePanels}
		>
			✖️
		</button>
	</div>

	{#if done}
		<p data-testid="sentence">{bank[sentenceOf(done)].text}</p>
		<button
			class="go"
			data-testid="builder-ok"
			data-say="ui.yes"
			aria-label={et.ui.yes}
			onclick={() => start(done)}
		>
			✔
		</button>
	{:else}
		<div class="cards">
			{#if !robot}
				{#each robots as r (r)}
					<PictureCard
						id="robot-{r}"
						say="robots.{r}"
						label={et.robots[r]}
						picture="robot.{r}"
						icon="🤖"
						onclick={() => (order.robot = r)}
					/>
				{/each}
			{:else if !job}
				{#each jobs as j (j)}
					<PictureCard
						id="job-{j}"
						say={sayJob(j)}
						read="jobs.{j}"
						label={et.jobs[j]}
						icon={JOB_ICONS[j]}
						onclick={() => (order.job = j)}
					/>
				{/each}
				{#if !view.intro}
					<PictureCard
						id="row"
						say="ui.row"
						label={et.ui.row}
						icon="🃏"
						onclick={() => row(robot)}
					/>
				{/if}
				{#if view.ai && !view.intro}
					<PictureCard id="wish" say="ui.other" label={et.ui.other} icon="✨" onclick={wish} />
				{/if}
			{:else}
				{#each things as t (t)}
					<PictureCard
						id="thing-{t}"
						say={sayThing(t)}
						read="{t in et.things ? 'things' : 'places'}.{t}"
						label={thingName(t)}
						{...pictureOf(job, t)}
						onclick={() => (order.thing = t)}
					/>
				{/each}
			{/if}
		</div>
	{/if}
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
		background: rgb(255 255 255 / 0.8);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		z-index: 1;
	}
	.words {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 28px;
	}
	.words button {
		width: 76px;
		height: 76px;
		padding: 0;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 40px;
		line-height: 1;
		touch-action: manipulation;
	}
	.words .now {
		border-color: #ff9a3c;
	}
	.words .close {
		margin-left: auto;
		font-size: 30px;
	}
	.cards {
		width: 100%;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--card, 132px), 1fr));
		gap: 8px;
	}
	p {
		margin: 8px 0 0;
		font:
			600 var(--text, 24px) system-ui,
			sans-serif;
		color: #3b3b4f;
	}
	.go {
		width: 140px;
		height: 112px;
		border-radius: 32px;
		border: 4px solid white;
		background: #5fc46a;
		color: white;
		font-size: 68px;
		line-height: 1;
		touch-action: manipulation;
	}
</style>
