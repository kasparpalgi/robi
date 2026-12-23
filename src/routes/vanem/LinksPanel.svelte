<script lang="ts">
	// The secret links that let another device in (server/gate.ts).
	let { links }: { links: { family: string; guest?: string } } = $props();

	let copied = $state('');
	async function copy(path: string) {
		await navigator.clipboard.writeText(new URL(path, location.href).href);
		copied = path;
	}
</script>

<h2>Kutsu mängima</h2>
<p>Ava link teises seadmes üks kord, edasi jääb seade meelde.</p>
<ul>
	{#if links.guest}
		<li>
			<button type="button" onclick={() => copy(links.guest!)}>Kopeeri külalise link</button>
			Külaline saab saart vaadata ja võistelda, aga mitte ehitada ega seadeid näha.
		</li>
	{/if}
	<li>
		<button type="button" onclick={() => copy(links.family)}>Kopeeri oma pere link</button>
		Avab kogu mängu koos tehisaruga. Anna ainult oma pere seadmetele.
	</li>
</ul>
{#if copied}<p role="status">Kopeeritud.</p>{/if}
