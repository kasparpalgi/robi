<script lang="ts">
	import { et } from '#lib/i18n/et.ts';
	import { touch } from '#lib/input/touch.ts';

	// A thumb stick (bottom-left, 140 px) and a jump button (bottom-right), for touch screens.
	const SIZE = 140;
	const REACH = SIZE / 2 - 28; // how far the knob travels from the middle

	let knob = $state({ x: 0, y: 0 });
	let id = -1;

	function aim(e: PointerEvent) {
		const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
		let dx = e.clientX - (box.left + box.width / 2);
		let dy = e.clientY - (box.top + box.height / 2);
		const length = Math.hypot(dx, dy);
		if (length > REACH) [dx, dy] = [(dx * REACH) / length, (dy * REACH) / length];
		knob = { x: dx, y: dy };
		touch.x = dx / REACH;
		touch.y = -dy / REACH; // up on the screen is forward
	}
	function release(e: PointerEvent) {
		if (e.pointerId !== id) return;
		id = -1;
		knob = { x: 0, y: 0 };
		touch.x = touch.y = 0;
	}
</script>

<div
	class="stick"
	data-testid="joystick"
	style:width="{SIZE}px"
	style:height="{SIZE}px"
	onpointerdown={(e) => {
		if (id !== -1) return;
		id = e.pointerId;
		(e.currentTarget as HTMLElement).setPointerCapture(id);
		aim(e);
	}}
	onpointermove={(e) => e.pointerId === id && aim(e)}
	onpointerup={release}
	onpointercancel={release}
	role="presentation"
>
	<div class="knob" style:transform="translate({knob.x}px, {knob.y}px)"></div>
</div>

<button
	class="jump"
	data-testid="jump"
	aria-label={et.ui.jump}
	onpointerdown={() => (touch.jump = true)}
	onpointerup={() => (touch.jump = false)}
	onpointercancel={() => (touch.jump = false)}
	onpointerleave={() => (touch.jump = false)}
>
	↑
</button>

<style>
	.stick,
	.jump {
		position: fixed;
		bottom: max(28px, env(safe-area-inset-bottom));
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.stick {
		left: max(28px, env(safe-area-inset-left));
		border-radius: 50%;
		background: rgb(255 255 255 / 0.35);
		border: 3px solid rgb(255 255 255 / 0.7);
		display: grid;
		place-items: center;
	}
	.knob {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.9);
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
	}
	.jump {
		right: max(28px, env(safe-area-inset-right));
		width: 96px;
		height: 96px;
		border-radius: 50%;
		border: 3px solid rgb(255 255 255 / 0.8);
		background: rgb(255 184 112 / 0.85);
		color: white;
		font-size: 44px;
		line-height: 1;
	}
	.jump:active {
		background: rgb(255 150 60 / 0.95);
	}
</style>
