<script lang="ts">
	import { canListen } from '#lib/input/mic.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { SttId } from '#lib/server/speech/providers/types.ts';
	import type { Settings } from '#lib/shared/settings.ts';
	import { SERVICES } from './services.ts';

	// Voice input: the switch, the service, how to get it working and what the child can say.
	let {
		voice,
		keys,
		ready
	}: { voice: Settings['voice']; keys: Record<SttId, string[]>; ready: SttId[] } = $props();

	// Behind 🛠️ Kopp makes a task of the first ones, and only answers the others (server/ai/prompts/maker.ts).
	const CHANGES = [
		'Lisa võistlus, kus auto sõidab teisele saarele. See auto oskab ka ujuda ja natuke lennata!',
		'Pane kanadele kiivrid pähe!',
		'Tee nii, et Kopp tantsib, kui torn saab valmis!'
	];
	const QUESTIONS = [
		'Miks Piilu kogu aeg ära eksib?',
		'Kumb võidaks jooksuvõistluse, sina või Jassu?',
		'Mida sa öösel teed, kui mina magan?'
	];

	const ids = Object.keys(SERVICES) as SttId[];
	let mic = $state(true);
	$effect(() => void (mic = canListen()));
</script>

<h2>Häälega rääkimine 🎤</h2>
{#if !mic}
	<p class="note" data-testid="no-mic">
		Selles aadressis brauser mikrofoni ei luba. Ava mäng serveri enda arvutis aadressil
		<code>http://localhost:3000</code> või pane mängule https-aadress.
	</p>
{/if}
<form method="POST" action="?/voice">
	<label>
		<input name="stt" type="checkbox" checked={voice.stt} /> Laps saab robotitega rääkida
	</label>
	<label>
		Kes kuulab
		<select name="provider" value={voice.sttProvider}>
			<option value="none">Mitte keegi</option>
			{#each ids as id (id)}
				<option value={id} disabled={!ready.includes(id)}>
					{SERVICES[id].name}{ready.includes(id) ? '' : ' (võti puudub)'}
				</option>
			{/each}
		</select>
	</label>
	<button>Salvesta</button>
</form>
<p><a href="/vanem/haal">🎤 Salvesta lapse hääle näited ja võrdle teenuseid</a></p>

<details open={!ready.length}>
	<summary>Kuidas hääl tööle saada</summary>
	<ol>
		<li>
			Pane vähemalt ühe teenuse võti serveri <code>.env</code> faili ja käivita server uuesti:
			<ul>
				{#each ids as id (id)}
					<li>
						{ready.includes(id) ? '✔' : '✖'} <strong>{SERVICES[id].name}</strong>: {SERVICES[id]
							.how}
						<code>{keys[id].join(', ')}</code>
					</li>
				{/each}
			</ul>
		</li>
		<li>
			Ava mäng aadressil <code>http://localhost:3000</code> või https kaudu. Mujal mikrofon ei tööta.
		</li>
		<li>
			<a href="/vanem/haal">Salvesta lapsega 10 lauset</a>. Kui brauser küsib, luba mikrofon. Siis
			vajuta „Võrdle teenuseid“.
		</li>
		<li>Vali siin parim teenus, pane linnuke ja salvesta. Mängu tuleb nupp 🎤.</li>
	</ol>
</details>
<details>
	<summary>Mida laps öelda saab</summary>
	<p>
		Hoia 🎤 all, oota, kuni nupp muutub punaseks, räägi ja lase lahti. Robot kordab, mida ta kuulis,
		ja alustab alles siis, kui laps vajutab ✔. Näiteks:
	</p>
	<ul>
		{#each Object.values(et.wishes) as wish (wish)}<li>{wish}</li>{/each}
	</ul>
	<h3>Suurem laps: nupp 🛠️</h3>
	<p>
		Nupp on lapsel, kellel on siin üleval linnuke „Võib muuta mängu ennast“. Räägi või kirjuta. Kopp
		pakub muudatuse välja, ja kui laps vajutab ✔, tehakse see mängu päriselt, tavaliselt tunni või
		paariga:
	</p>
	<ul>
		{#each CHANGES as line (line)}<li>{line}</li>{/each}
	</ul>
	<p>Kõigele muule vastab Kopp lihtsalt naljaga:</p>
	<ul>
		{#each QUESTIONS as line (line)}<li>{line}</li>{/each}
	</ul>
</details>

<style>
	.note {
		background: #fff4d6;
		padding: 0.5rem;
	}
	form {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	label:has(select) {
		display: grid;
		gap: 0.2rem;
	}
	button {
		padding: 0.5rem 1rem;
		font-size: inherit;
	}
	details {
		margin: 0.5rem 0;
	}
</style>
