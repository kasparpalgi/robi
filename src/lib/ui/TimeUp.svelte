<!-- Time is up: a picture and two words, no timer and no scolding. -->
<div class="over" data-testid="time-up" role="alert">
	<div class="moon">😴</div>
	<p>Aeg on läbi</p>
</div>

<style>
	.over {
		position: fixed;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		background: #1f2a5c;
		color: #fff;
		font:
			700 40px system-ui,
			sans-serif;
		z-index: 10;
	}
	.moon {
		font-size: 160px;
	}
</style>
