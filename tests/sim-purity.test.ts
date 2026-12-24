import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

const SIM_DIR = 'src/lib/sim';
// `from 'three'`, `import 'svelte/store'`, `import('$app/env')` and the like.
const FORBIDDEN = /(?:\bfrom|\bimport)\s*\(?\s*['"](three|svelte|\$app)(?:\/[^'"]*)?['"]/g;

function forbiddenImports(source: string): string[] {
	return [...source.matchAll(FORBIDDEN)].map((m) => m[0]);
}

const files = readdirSync(SIM_DIR, { recursive: true, encoding: 'utf8' }).filter((f) =>
	/\.(ts|js)$/.test(f)
);

/** The sim files a file imports at run time (`import type` and `{ type X }` only do not count). */
function imports(file: string): string[] {
	const source = readFileSync(join(SIM_DIR, file), 'utf8');
	return [...source.matchAll(/^import (?!type )([^;]*?) from '(\.[^']+)'/gms)]
		.filter(([, what]) => !/^\{\s*(type \w+,?\s*)+\}$/.test(what))
		.map(([, , to]) => normalize(join(dirname(file), to)));
}

describe('src/lib/sim stays pure', () => {
	it('no file imports three, svelte or $app/*', () => {
		expect(files.length).toBeGreaterThan(0);
		const bad = files.flatMap((f) =>
			forbiddenImports(readFileSync(join(SIM_DIR, f), 'utf8')).map((i) => `${f}: ${i}`)
		);
		expect(bad).toEqual([]);
	});

	// Two computers run the same island (lib/shared-island.ts). These may differ in the last digit from one browser to
	// another. Allowed: what is worked out once and then sent as it is, and what the rounding of `hashWhole` hides.
	it('uses no mathematics that differs between browsers', () => {
		const allowed = ['island.ts', 'ride.ts', join('catalog', 'playground.ts')];
		const bad = files
			.filter((f) => !f.endsWith('.test.ts') && !allowed.includes(f))
			.filter((f) =>
				/Math\.(hypot|sin|cos|tan|atan2?|exp|log\w*|pow|cbrt|random)\(|\bDate\b/.test(
					readFileSync(join(SIM_DIR, f), 'utf8').replace(/`[^`]*`|\/\/.*/g, '')
				)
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

	// In a cycle, a constant worked out as a module loads can read another one before it exists:
	// the production bundle then sees NaN where the tests saw a number.
	it('has no import cycles', () => {
		const cycles: string[] = [];
		const done = new Set<string>(); // files whose imports have all been followed
		const visit = (file: string, path: string[]) => {
			for (const next of imports(file)) {
				if (path.includes(next)) cycles.push([...path.slice(path.indexOf(next)), next].join(' → '));
				else if (!done.has(next)) visit(next, [...path, next]);
			}
			done.add(file);
		};
		for (const f of files.filter((f) => !f.endsWith('.test.ts'))) if (!done.has(f)) visit(f, [f]);
		expect(cycles).toEqual([]);
	});
});
