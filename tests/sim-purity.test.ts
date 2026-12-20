import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SIM_DIR = 'src/lib/sim';
// `from 'three'`, `import 'svelte/store'`, `import('$app/env')` and the like.
const FORBIDDEN = /(?:\bfrom|\bimport)\s*\(?\s*['"](three|svelte|\$app)(?:\/[^'"]*)?['"]/g;

function forbiddenImports(source: string): string[] {
	return [...source.matchAll(FORBIDDEN)].map((m) => m[0]);
}

describe('src/lib/sim stays pure', () => {
	it('no file imports three, svelte or $app/*', () => {
		const files = readdirSync(SIM_DIR, { recursive: true, encoding: 'utf8' }).filter((f) =>
			/\.(ts|js)$/.test(f)
		);
		expect(files.length).toBeGreaterThan(0);
		const bad = files.flatMap((f) =>
			forbiddenImports(readFileSync(join(SIM_DIR, f), 'utf8')).map((i) => `${f}: ${i}`)
		);
		expect(bad).toEqual([]);
	});

	it('the check catches each forbidden import form', () => {
		const sample = `import * as THREE from 'three';
			import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
			import { mount } from 'svelte';
			import 'svelte/internal';
			const env = await import('$app/env');
			import { threeish } from './threeish.ts';`;
		expect(forbiddenImports(sample)).toHaveLength(5);
	});
});
