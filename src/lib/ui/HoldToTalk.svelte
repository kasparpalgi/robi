<script lang="ts">
	import { listen, type Listening } from '#lib/input/mic.ts';
	import { et } from '#lib/i18n/et.ts';

	// 🎤: hold it, talk, let go. The ring appears when the microphone is really on, so the child knows when to
	// start (`on`). `heard` gets the recording, or null when it was only a tap. The page shows `busy` while it works.
	let {
		heard,
		failed,
		busy = false,
		on = $bindable(false)
	}: {
		heard: (wav: Blob | null) => void;
		failed: () => void;
		busy?: boolean;
		on?: boolean;
	} = $props();

	let held = false;
	let gone = false; // taken off the screen: let the microphone go and forget what it heard
	let mic: Listening | null = null;

	async function down(e: PointerEvent) {
		if (busy || held || mic) return;
		held = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		try {
			mic = await listen(up);
		} catch {
			held = false;
			return failed();
		}
		on = true;
		if (!held) await finish(); // let go before the microphone was on
	}
	function up() {
		if (!held) return;
		held = false;
		if (mic) void finish();
	}
	async function finish() {
		const m = mic!;
		on = false;
		const wav = await m.stop();
		mic = null;
		if (!gone) heard(wav);
	}
	$effect(() => () => {
		gone = true;
		if (held) up();
	});
</script>

<button
	data-testid="talk-button"
	class={{ on, busy }}
	aria-label={et.ui.talk}
	title={et.ui.talk}
	onpointerdown={down}
	onpointerup={up}
	onpointercancel={up}
	oncontextmenu={(e) => e.preventDefault()}
>
	{busy ? '💭' : '🎤'}
</button>

<style>
	button {
		width: 96px;
		height: 96px;
		border-radius: 50%;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.65);
		font-size: 48px;
		line-height: 1;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.on {
		background: #ff8f7a;
		animation: listen 0.9s ease-out infinite;
	}
	.busy {
		opacity: 0.8;
	}
	@keyframes listen {
		from {
			box-shadow: 0 0 0 0 rgb(255 110 90 / 0.8);
		}
		to {
			box-shadow: 0 0 0 36px rgb(255 110 90 / 0);
		}
	}
</style>
