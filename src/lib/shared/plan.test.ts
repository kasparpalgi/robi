import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFS, Plan, TEMPLATES, paramsOf } from './plan.ts';

const fixture = (name: string) => JSON.parse(readFileSync(`tests/fixtures/ai/${name}`, 'utf8'));

describe('the AI plan', () => {
	it('takes a plan made only of catalogue ids', () => {
		const plan = Plan.parse(fixture('treehouse.json'));
		expect(plan.build.parts.map((p) => p.template)).toEqual(['treehouse', 'pool']);
		expect(paramsOf(plan.build.parts[1])).toEqual({ w: 6, d: 4 });
	});

	it('lists every blueprint and every object a child can place', () => {
		expect(TEMPLATES).toContain('slideTower');
		expect(DEFS).toContain('rocket');
		expect(DEFS).not.toContain('station');
	});

	it('refuses unknown ids, bad params, a long line and attaching to a later part', () => {
		const ok = fixture('treehouse.json');
		expect(Plan.safeParse(fixture('unknown-template.json')).success).toBe(false);
		const part = (p: object) => ({
			...ok,
			build: { ...ok.build, parts: [{ ...ok.build.parts[0], ...p }] }
		});
		expect(Plan.safeParse(part({ params: [{ name: 'size', value: 'XL' }] })).success).toBe(false);
		expect(Plan.safeParse(part({ attach: 'east', to: 0 })).success).toBe(false);
		const empty = { ...ok, build: { name: '', parts: [] }, objects: [], intent: 'approximate' };
		expect(Plan.safeParse(empty).success).toBe(false); // an offer of nothing
		expect(Plan.safeParse({ ...empty, intent: 'talk' }).success).toBe(true);
		expect(Plan.safeParse(fixture('flying-car.json')).success).toBe(true);
		expect(Plan.safeParse({ ...ok, say: 'a'.repeat(141) }).success).toBe(false);
		expect(Plan.safeParse({ ...ok, objects: [{ def: 'station', count: 1 }] }).success).toBe(false);
	});
});
