<script lang="ts">
	import { renderAvatar } from '#lib/render/thumbnails.ts';

	// The friend's avatar.
	let { look, color, size = 110 }: { look: number; color: number; size?: number } = $props();
	const src = $derived(renderAvatar(look, color));
</script>

<img {src} alt="" width={size} height={size} />
