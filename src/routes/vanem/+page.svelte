<script lang="ts">
	import AiPanel from './AiPanel.svelte';
	import Howto from './Howto.svelte';
	import LinksPanel from './LinksPanel.svelte';
	import ReadingPanel from './ReadingPanel.svelte';
	import VoicePanel from './VoicePanel.svelte';

	let { data, form } = $props();
	let confirming = $state('');
	/** The copy of a day, or (with a time) what was built on a computer that had lost the island to another one. */
	const copyName = (name: string) => {
		const [day, time] = name.split('T');
		if (!time) return day;
		const at = new Date(`${day}T${time.replace(/(..)(..)(..)/, '$1:$2:$3')}Z`);
		return `${at.toLocaleString('et')} (teises arvutis, saarele ei jõudnud)`;
	};
	const left = (s: {
		session: { perDayMinutes: number; extraToday: number };
		usage: { seconds: number };
	}) =>
		Math.max(0, s.session.perDayMinutes + s.session.extraToday - Math.ceil(s.usage.seconds / 60));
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

		<h2>Mänguaeg</h2>
		<form method="POST" action="?/save">
			<label>
				Üks mäng (min) <input
					name="minutes"
					type="number"
					min="1"
					max="120"
					value={s.session.minutes}
				/>
			</label>
			<label>
				Päevas kokku (min) <input
					name="perDay"
					type="number"
					min="1"
					max="600"
					value={s.session.perDayMinutes}
				/>
			</label>
			<label>
				Võistluste raskus 🏆
				<select name="raceLevel" value={String(s.raceLevel)}>
					<option value="0">⭐ Kerge</option>
					<option value="1">⭐⭐ Raskem</option>
					<option value="2">⭐⭐⭐ Väga raske</option>
				</select>
			</label>
			<label>
				<input name="reading" type="checkbox" checked={s.reading} /> Lugema õppimine (suured trükitähed,
				hiire all loetakse sõna tähthaaval ette, Kopp küsib vahel tähte)
			</label>
			<label>
				<input name="calm" type="checkbox" checked={s.calmMode} /> Rahulik ehitamine (robotid ei katkesta)
			</label>
			<label><input name="tts" type="checkbox" checked={s.voice.tts} /> Robotid räägivad</label>
			<label>
				Graafika
				<select name="quality" value={s.quality}>
					<option value="high">Ilus</option>
					<option value="low">Kiire</option>
				</select>
			</label>
			<button>Salvesta</button>
		</form>
		<p>Täna jäänud: <strong data-testid="left">{left(s)}</strong> min.</p>
		<form method="POST" action="?/extra"><button>+5 min täna</button></form>

		{#if data.links}<LinksPanel links={data.links} />{/if}

		<ReadingPanel learning={data.learning} />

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
					<button type="button" onclick={() => (confirming = date)}>Taasta</button>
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
