<script lang="ts">
	import { et } from '#lib/i18n/et.ts';
	import { leaveWish } from '#lib/input/wish.ts';
	import type { RobotId } from '#lib/shared/save.ts';
	import type { Settings } from '#lib/shared/settings.ts';
	import type { AiLogEntry } from '#lib/server/store/log.ts';

	// The parent's AI settings and the AI log (doc/plan/06-safety.md › The parent area).
	let {
		ai,
		info
	}: {
		ai: Settings['ai'];
		info: {
			reachable: boolean;
			claude: boolean;
			on: boolean;
			logDays: string[];
			logDay: string;
			log: AiLogEntry[];
		};
	} = $props();

	let wish = $state('');
	let robot = $state<RobotId>('kopp');

	const month = new Date().toISOString().slice(0, 7);
	const spent = $derived(ai.month === month ? ai.spentThisMonthUsd : 0);
	const here = $derived(ai.hereUntil > Date.now());
	const usd = (n: number) => `$${n.toFixed(n < 0.01 ? 4 : 2)}`;
	const said = (e: AiLogEntry) => {
		const o = e.output as
			{ say?: string | string[]; suitable?: boolean; reason?: string } | string | undefined;
		if (typeof o === 'string') return o;
		if (o?.say) return [o.say].flat().join(' ');
		return o?.suitable !== undefined ? `${o.suitable ? 'sobib' : 'ei sobi'}: ${o.reason}` : '';
	};
</script>

<h2>Tehisaru (AI)</h2>
{#if !info.reachable}
	<p class="note">
		Serveris pole AI-d, kellelt küsida (vaata .env.example). Robotid töötavad ilma.
	</p>
{:else if ai.planner.provider === 'claude-code' && !info.claude}
	<p class="note">Selles arvutis pole Claude'i tellimust. Vastab API võti, mis on tasuline.</p>
{/if}
<form method="POST" action="?/ai">
	<label>
		Režiim
		<select name="mode" value={ai.mode}>
			<option value="off">Väljas</option>
			<option value="with-parent">Ainult kui vanem on kõrval</option>
			<option value="solo">Sees</option>
		</select>
	</label>
	<label>
		Kes vastab
		<select name="provider" value={ai.planner.provider}>
			<option value="claude-code">Selle arvuti Claude'i tellimus (lisatasuta)</option>
			<option value="anthropic">Claude'i API võti (tasuline)</option>
			<option value="openai-compatible">Muu server (.env)</option>
		</select>
	</label>
	<label>
		Küsimusi päevas <input
			name="dailyCalls"
			type="number"
			min="0"
			max="1000"
			value={ai.dailyCalls}
		/>
	</label>
	<label>
		Kuu eelarve ($) <input
			name="budget"
			type="number"
			min="0"
			max="100"
			step="0.5"
			value={ai.monthlyBudgetUsd}
		/>
	</label>
	<label>Plaanide mudel <input name="planner" value={ai.planner.model} /></label>
	<label>Vestluse mudel <input name="talker" value={ai.talker.model} /></label>
	<label>Kontrolli mudel <input name="checker" value={ai.checker.model} /></label>
	<label>
		<input name="check" type="checkbox" checked={ai.check} /> Teine arvamus igale vastusele
	</label>
	<button>Salvesta</button>
</form>
<p>
	Sel kuul kulunud: <strong data-testid="spent">{usd(spent)}</strong> / {usd(ai.monthlyBudgetUsd)}.
	Täna küsitud: {ai.calls.date === new Date().toISOString().slice(0, 10) ? ai.calls.count : 0} / {ai.dailyCalls}.
</p>
{#if ai.mode === 'with-parent'}
	<form method="POST" action="?/here">
		<button>Olen siin</button>
		{#if here}<span role="status">
				AI on sees kuni {new Date(ai.hereUntil).toLocaleTimeString('et')}.
			</span>{/if}
	</form>
{/if}

{#if info.on}
	<h3>Kirjuta lapse soov robotile</h3>
	<form
		onsubmit={(e) => {
			e.preventDefault();
			leaveWish(wish, robot);
			location.href = '/';
		}}
	>
		<label>
			Robot
			<select bind:value={robot}>
				{#each Object.entries(et.robots) as [id, name] (id)}<option value={id}>
						{name}
					</option>{/each}
			</select>
		</label>
		<label>
			Soov <input
				bind:value={wish}
				maxlength="300"
				placeholder="Ma tahan lendavat autot"
				required
			/>
		</label>
		<button>Saada mängu</button>
	</form>
{/if}

<h3>AI logi</h3>
{#if info.logDays.length}
	<p>
		{#each info.logDays.slice(0, 7) as d (d)}
			<a href="?log={d}" aria-current={d === info.logDay}>{d}</a>{' '}
		{/each}
	</p>
	<table>
		<thead><tr><th>Aeg</th><th>Laps</th><th>Robot</th><th>Hind</th></tr></thead>
		<tbody>
			{#each info.log as e, i (i)}
				<tr class={{ blocked: e.blocked }}>
					<td>{e.t.slice(11, 16)}</td>
					<td>{e.kind === 'check' ? '(kontroll)' : e.input}</td>
					<td>
						{said(e)}{#if e.blocked}
							<strong>[{e.blocked}]</strong>{/if}
					</td>
					<td>{e.costUsd ? usd(e.costUsd) : '–'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{:else}
	<p>Logi on veel tühi.</p>
{/if}

<style>
	.note {
		background: #fff4d6;
		padding: 0.5rem;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.85em;
	}
	td,
	th {
		border-bottom: 1px solid #ddd;
		padding: 0.25rem;
		text-align: left;
		vertical-align: top;
	}
	.blocked {
		color: #b00020;
	}
	a[aria-current='true'] {
		font-weight: 700;
	}
</style>
