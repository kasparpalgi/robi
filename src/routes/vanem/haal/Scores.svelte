<script lang="ts">
	import type { Score } from '#lib/server/speech/samples.ts';
	import type { SttId } from '#lib/server/speech/providers/types.ts';
	import { SERVICES } from '../services.ts';

	// How well each service understood the child: the best first.
	let { ready, scores, recorded }: { ready: SttId[]; scores: Score[]; recorded: number } = $props();
	let waiting = $state(false);
	const name = (id: string) => SERVICES[id as SttId].name;
	$effect(() => {
		if (scores.length) waiting = false;
	});
</script>

{#if !ready.length}
	<p>
		Ühegi teenuse võtit pole veel. <a href="/vanem">Vanema alas</a> on kirjas, kuidas see saada.
	</p>
{:else if recorded}
	<form method="POST" action="?/compare" onsubmit={() => (waiting = true)}>
		<button>Võrdle teenuseid ({ready.map(name).join(', ')})</button>
		{#if waiting}<span role="status">Kuulan… (kuni minut)</span>{/if}
	</form>
{/if}

{#if scores.length}
	<table data-testid="scores">
		<thead><tr><th>Teenus</th><th>Sai aru</th><th>Valesid sõnu</th><th>Aeg</th></tr></thead>
		<tbody>
			{#each scores as s, i (s.id)}
				<tr>
					<td>{i || !s.understood ? '' : '🏆 '}{name(s.id)}</td>
					<td>{s.understood} / {s.of}</td>
					<td>{Math.round(s.wer * 100)}%</td>
					<td>{(s.ms / 1000).toFixed(1)} s</td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#each scores as s (s.id)}
		<details>
			<summary>{name(s.id)}: mida ta kuulis</summary>
			<ul>
				{#each s.heard as h (h.name)}<li>
						{h.ok ? '✔' : '✖'}
						{h.said} → {h.heard || '(ei midagi)'}
					</li>{/each}
			</ul>
		</details>
	{/each}
{/if}

<style>
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.3rem;
		border-bottom: 1px solid #ddd;
		text-align: left;
	}
</style>
