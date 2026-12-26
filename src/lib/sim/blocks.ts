import { AIR, isBlock } from './world.ts';

// The block grid as text: run-length pairs [count 1..255, block] in base64. A fresh island's 131,072 cells take about 6 KB.

export function encodeBlocks(blocks: Uint8Array): string {
	const runs: number[] = [];
	for (let i = 0; i < blocks.length;) {
		let n = 1;
		while (n < 255 && blocks[i + n] === blocks[i]) n++;
		runs.push(n, blocks[i]);
		i += n;
	}
	return new Uint8Array(runs).toBase64();
}

/** Throws when it is not `length` blocks. `also`: another number that is allowed among them. */
export function decodeBlocks(text: string, length: number, also = AIR): Uint8Array {
	const runs = Uint8Array.fromBase64(text);
	const blocks = new Uint8Array(length);
	let i = 0;
	for (let r = 0; r < runs.length; r += 2) {
		const [n, block] = [runs[r], runs[r + 1]];
		if (i + n > length || !(block === AIR || block === also || isBlock(block)))
			throw new Error('bad block data');
		blocks.fill(block, i, i + n);
		i += n;
	}
	if (i !== length) throw new Error('bad block data');
	return blocks;
}
