<script lang="ts">
	// The secret links that let another device in (server/gate.ts).
	let { links }: { links: { family: string; guest?: string } } = $props();

	// The game on the internet, when this one is only on this computer (FAMILY_LINK in .env).
	const there = $derived(URL.canParse(links.family) ? new URL(links.family).host : '');
	let copied = $state('');
	async function copy(path: string) {
		await navigator.clipboard.writeText(new URL(path, location.href).href);
		copied = path;
	}
</script>

<h2>Kutsu mängima</h2>
{#if there}
	<p>
		Siin on mäng ainult selles arvutis. Internetis on see aadressil <strong>{there}</strong>, oma
		saare ja oma mängijatega. <a href={links.family}>Ava see siin arvutis</a>
	</p>
{/if}
<p>
	Saada link teise seadmesse ja ava seal üks kord. Edasi jääb seade meelde: parooli ei ole ja laps
	puudutab lihtsalt oma nägu.
</p>
<ul>
	{#if links.guest}
		<li>
			<button type="button" onclick={() => copy(links.guest!)}>Kopeeri külalise link</button>
			Külaline saab saart vaadata ja võistelda, aga mitte ehitada ega seadeid näha. Kui lubad seda „Kõigile“
			all, saab ta lapse loal ka saarel kaasa mängida: kõndida, loomi pesta ja mütsi kanda.
		</li>
	{/if}
	<li>
		<button type="button" onclick={() => copy(links.family)}>Kopeeri oma pere link</button>
		Avab kogu mängu koos tehisaruga. Anna ainult oma pere seadmetele.
	</li>
</ul>
{#if copied}<p role="status">Kopeeritud.</p>{/if}
