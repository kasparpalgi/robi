<script lang="ts">
	import { navigating } from '$app/state';
	import AiPanel from './AiPanel.svelte';
	import ChildPanel from './ChildPanel.svelte';
	import Howto from './Howto.svelte';
	import LinksPanel from './LinksPanel.svelte';
	import VoicePanel from './VoicePanel.svelte';

	let { data, form } = $props();
	let confirming = $state('');
	// Before the scripts are up a tap would do nothing, and while another child is on the way it would be about
	// the one before: until then the buttons that need the page itself are off.
	let up = $state(false);
	$effect(() => void (up = true));
	const waiting = $derived(!up || navigating.to !== null);
	/** The copy of a day, or (with a time) what was built on a computer that had lost the island to another one. */
	const copyName = (name: string) => {
		const [day, time] = name.split('T');
		if (!time) return day;
		const at = new Date(`${day}T${time.replace(/(..)(..)(..)/, '$1:$2:$3')}Z`);
		return `${at.toLocaleString('et')} (teises arvutis, saarele ei jõudnud)`;
	};
</script>

<svelte:head><title>Vanema ala</title></svelte:head>

<main>
	<h1>Vanema ala</h1>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

	{#if data.state === 'setup'}
		<p>Vali PIN-kood (4–6 numbrit). Seda on vaja, et siia sisse pääseda.</p>
		<form method="POST" action="?/setup">
			<label>
				PIN <input
					name="pin"
					type="password"
					inputmode="numeric"
					autocomplete="new-password"
					maxlength="6"
					required
				/>
			</label>
			<label>
				Veel kord <input
					name="again"
					type="password"
					inputmode="numeric"
					autocomplete="new-password"
					maxlength="6"
					required
				/>
			</label>
			<button>Salvesta</button>
		</form>
	{:else if data.state === 'login'}
		{#if data.locked}<p>Liiga palju katseid. Proovi mõne minuti pärast uuesti.</p>{/if}
		<form method="POST" action="?/login">
			<label>
				PIN <input
					name="pin"
					type="password"
					inputmode="numeric"
					autocomplete="current-password"
					maxlength="6"
					required
				/>
			</label>
			<button>Sisene</button>
		</form>
		<p><a href="/">← Mängu</a></p>
	{:else}
		{const s = $derived(data.settings)}
		<p><a href="/">← Mängu</a></p>
		<Howto />

		{#key data.child.id}
			<ChildPanel profiles={data.profiles} child={data.child} learning={data.learning} {waiting} />
		{/key}

		<h2>Kõigile</h2>
		<form method="POST" action="?/all">
			<label>
				<input name="calm" type="checkbox" checked={s.calmMode} /> Rahulik ehitamine (robotid ei katkesta)
			</label>
			<label><input name="tts" type="checkbox" checked={s.voice.tts} /> Robotid räägivad</label>
			<label>
				<input name="guests" type="checkbox" checked={s.guestsPlay} /> Külaline võib saarel kaasa mängida,
				kui laps ta sisse laseb
			</label>
			<label>
				Graafika
				<select name="quality" value={s.quality}>
					<option value="high">Ilus</option>
					<option value="low">Kiire</option>
				</select>
			</label>
			<button>Salvesta</button>
		</form>
		{#if data.links}<LinksPanel links={data.links} />{/if}

		<VoicePanel voice={s.voice} keys={data.keys} ready={data.ready} />

		<AiPanel ai={s.ai} info={data.ai} />

		<h2>Maailmad</h2>
		<ul>
			{#each data.worlds as w (w)}
				<li>
					<a href="?world={w}" aria-current={w === data.id}>{w}</a>
					{#if w === s.activeWorld}(mängus){/if}
				</li>
			{/each}
		</ul>
		<form method="POST" action="?/newWorld"><button>Uus maailm</button></form>
		<form method="POST" action="?/intro">
			<button>Alusta tutvustust uuesti</button>
			{#if form?.intro}<span role="status">Tutvustus algab järgmises mängus.</span>{/if}
		</form>

		<h3>{data.id}</h3>
		<a href="/api/parent/export?id={data.id}" download>Lae alla (JSON)</a>
		{#if data.id !== s.activeWorld}
			<form method="POST" action="?/play">
				<input type="hidden" name="id" value={data.id} />
				<button>Mängi seda</button>
			</form>
		{/if}
		<h3>Varukoopiad</h3>
		{#each data.snapshots as date (date)}
			<form method="POST" action="?/restore">
				<input type="hidden" name="id" value={data.id} />
				<input type="hidden" name="date" value={date} />
				{copyName(date)}
				{#if confirming === date}
					Kindel? Praegune maailm asendatakse. <button>Jah, taasta</button>
					<button type="button" onclick={() => (confirming = '')}>Ei</button>
				{:else}
					<button type="button" disabled={waiting} onclick={() => (confirming = date)}>
						Taasta
					</button>
				{/if}
			</form>
		{:else}
			<p>Varukoopiaid pole veel.</p>
		{/each}

		<form method="POST" action="?/logout"><button>Välju</button></form>
	{/if}
</main>

<style>
	:global(html:has(main), body:has(main)) {
		overflow: auto;
	}
	main {
		max-width: 36rem;
		margin: 0 auto;
		padding: 1rem;
		font:
			18px/1.5 system-ui,
			sans-serif;
	}
	form {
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
	.error {
		color: #b00020;
		font-weight: 600;
	}
	button {
		padding: 0.5rem 1rem;
		font-size: inherit;
	}
</style>
