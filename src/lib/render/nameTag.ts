import { CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';

// A child's name over its avatar: big round letters in its own colour, and a wave runs through them now and then.

const PX = 96; // of the picture of one letter
const SIZE = 0.52; // blocks: how big a letter's picture is
const EVERY = 4; // seconds from one wave to the next
const FONT = `900 ${PX * 0.68}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;

/** One letter, and how wide it is as a part of its picture. */
function letter(char: string, color: number): [Sprite, number] {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = PX;
	const g = canvas.getContext('2d')!;
	g.font = FONT;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.lineJoin = 'round';
	g.lineWidth = 16;
	g.strokeStyle = '#3b3b4f';
	g.strokeText(char, PX / 2, PX * 0.55);
	g.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
	g.fillText(char, PX / 2, PX * 0.55);
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const sprite = new Sprite(new SpriteMaterial({ map, depthWrite: false }));
	sprite.scale.setScalar(SIZE);
	return [sprite, (g.measureText(char).width + 9) / PX];
}

export function createNameTag(color: number) {
	const group = new Group();
	let shown = '';
	let letters: { sprite: Sprite; x: number }[] = [];

	function write(name: string) {
		for (const { sprite } of letters) (sprite.material.map?.dispose(), sprite.material.dispose());
		const drawn = [...name].map((char) => letter(char, color));
		let x = -drawn.reduce((sum, [, width]) => sum + width, 0) / 2;
		letters = drawn.map(([sprite, width]) => ({ sprite, x: (x += width) - width / 2 }));
		group.clear();
		if (letters.length) group.add(...letters.map((l) => l.sprite));
		shown = name;
	}

	return {
		group,
		show(name: string) {
			if (name !== shown) write(name);
			const t = (performance.now() / 1000) % EVERY;
			// All stand at one point, and `center` moves each to its place on the screen: the name always faces the child.
			for (const [i, { sprite, x }] of letters.entries()) {
				const hop = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - i * 0.12) / 0.4)));
				sprite.center.set(0.5 - x, 0.5 - hop * 0.35);
			}
		}
	};
}
