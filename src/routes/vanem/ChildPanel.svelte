<script lang="ts">
	import { tick } from 'svelte';
	import type { Learning } from '#lib/shared/learning.ts';
	import type { Profile } from '#lib/shared/profile.ts';
	import AvatarPicker from '#lib/ui/AvatarPicker.svelte';
	import Face from '#lib/ui/Face.svelte';
	import ReadingPanel from './ReadingPanel.svelte';

	// Who can play, and what the parent sets for each: the time, the races, reading, the name and the face (shared/profile.ts).
	// `waiting`: a tap now would be lost, or about the wrong child (+page.svelte).
	type Props = { profiles: Profile[]; child: Profile; learning: Learning; waiting: boolean };
	let { profiles, child, learning, waiting }: Props = $props();

	let drawing = $state(false); // the faces need WebGL, which the server has not
	$effect(() => void (drawing = true));
	let removing = $state(false);
	let picking = $state<'add' | 'face' | null>(null); // what the avatar picker is up for
	let picked = $state({ look: 0, color: 0 });
	let send: HTMLFormElement;
	async function pick(look: number, color: number) {
		picked = { look, color };
		await tick();
		send.requestSubmit();
	}

	const several = $derived(profiles.length > 1);
	const at = $derived(`&laps=${child.id}`); // the page comes back to the same child
	const left = $derived(
		Math.max(
			0,
			child.session.perDayMinutes + child.session.extraToday - Math.ceil(child.usage.seconds / 60)
		)
	);
</script>

<h2>Mängijad</h2>
<p>
	Kui mängijaid on mitu, algab mäng nägudega ja laps puudutab enda oma. Igaühel on oma mänguaeg,
	selged kirjatähed, võidetud ⭐ ja võistluste raskus.
</p>
<nav>
	{#each profiles as { id, look, color, name }, i (id)}
		<a
			href="?laps={id}"
			data-testid="child-{id}"
			aria-label={name || `Mängija ${i + 1}`}
			aria-current={id === child.id}
		>
			{#if drawing}<Face {look} {color} size={90} />{/if}
			{#if name}<span>{name}</span>{/if}
		</a>
	{/each}
	<button type="button" disabled={waiting} onclick={() => (picking = 'add')}>Lisa mängija</button>
</nav>
<form method="POST" action="?/{picking ?? 'add'}{at}" bind:this={send} hidden>
	<input type="hidden" name="look" value={picked.look} />
	<input type="hidden" name="color" value={picked.color} />
</form>
{#if picking}<AvatarPicker {pick} />{/if}
{#if several}
	<form method="POST" action="?/remove{at}">
		{#if removing}
			<span>
				Kindel? Selle mängija selged kirjatähed, võidetud ⭐ ja ajad kustutatakse. Saar jääb alles.
			</span>
			<button disabled={waiting}>Jah, eemalda</button>
			<button type="button" onclick={() => (removing = false)}>Ei</button>
		{:else}
			<button type="button" disabled={waiting} onclick={() => (picking = 'face')}>
				Muuda nägu
			</button>
			<button type="button" disabled={waiting} onclick={() => (removing = true)}>
				Eemalda mängija
			</button>
		{/if}
	</form>
{/if}

<form method="POST" action="?/name{at}">
	<label>
		Nimi (mängu alguses näo all ja mängus pea kohal; külalised seda ei näe)
		<input name="name" maxlength="12" autocomplete="off" value={child.name} />
	</label>
	<button disabled={waiting}>Salvesta nimi</button>
</form>

<h2>Mänguaeg</h2>
<form method="POST" action="?/save{at}">
	<label>
		Üks mäng (min) <input
			name="minutes"
			type="number"
			min="1"
			max="120"
			value={child.session.minutes}
		/>
	</label>
	<label>
		Päevas kokku (min) <input
			name="perDay"
			type="number"
			min="1"
			max="600"
			value={child.session.perDayMinutes}
		/>
	</label>
	<label>
		Võistluste raskus 🏆
		<select name="raceLevel" value={String(child.raceLevel)}>
			<option value="0">⭐ Kerge</option>
			<option value="1">⭐⭐ Raskem</option>
			<option value="2">⭐⭐⭐ Väga raske</option>
		</select>
	</label>
	<label>
		<input name="reading" type="checkbox" checked={child.reading} /> Lugema õppimine (suured trükitähed,
		hiire all loetakse sõna tähthaaval ette, Kopp küsib vahel tähte)
	</label>
	<label>
		<input name="maker" type="checkbox" checked={child.maker} /> Võib muuta mängu ennast 🛠️ (suuremale
		lapsele: ta ütleb Kopale, mida tahab, ja tema ✔ paneb programmeeriva tehisaru tööle)
	</label>
	<button>Salvesta</button>
</form>
<p>Täna jäänud: <strong data-testid="left">{left}</strong> min.</p>
<form method="POST" action="?/extra{at}"><button>+5 min täna</button></form>

<ReadingPanel {learning} />

<style>
	form:not([hidden]) {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	label {
		display: grid;
		gap: 0.2rem;
	}
	label:has(input[type='checkbox']) {
		display: flex;
		gap: 0.5rem;
	}
	button {
		padding: 0.5rem 1rem;
		font-size: inherit;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}
	a {
		min-width: 90px;
		min-height: 90px;
		color: inherit;
		text-align: center;
		text-decoration: none;
		border: 4px solid transparent;
		border-radius: 20px;
	}
	a span {
		display: block;
		font-weight: bold;
	}
	a[aria-current='true'] {
		border-color: #3b3b4f;
	}
</style>
