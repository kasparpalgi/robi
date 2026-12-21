<script lang="ts">
	// A small gear for the parent: a 3-second press opens the parent area, so a child never
	// gets there by accident.
	let timer: ReturnType<typeof setTimeout> | undefined;
	let holding = $state(false);
	function down() {
		holding = true;
		timer = setTimeout(() => (location.href = '/vanem'), 3000);
	}
	function up() {
		holding = false;
		clearTimeout(timer);
	}
</script>

<button
	data-testid="gear"
	class={{ holding }}
	aria-label="Vanema ala"
	onpointerdown={down}
	onpointerup={up}
	onpointerleave={up}
	onpointercancel={up}
	oncontextmenu={(e) => e.preventDefault()}
>
	⚙️
</button>

<style>
	button {
		position: fixed;
		right: max(8px, env(safe-area-inset-right));
		bottom: 8px;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.25);
		font-size: 22px;
		opacity: 0.5;
		touch-action: none;
		z-index: 20; /* above the end of a session */
		user-select: none;
		-webkit-user-select: none;
	}
	.holding {
		animation: spin 3s linear;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
