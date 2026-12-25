import { expect, test, type Page } from '@playwright/test';

// The car, the boat and Kopp's little challenges (sim/drive/), as a child plays with them: a tap gets in, a tap drives, 🚪 gets out.

const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/ride/${name}.png` });
const me = (page: Page) =>
	page.evaluate(() => {
		const { pos, seat } = window.robi.world.players.get('p1')!;
		return { pos, seat };
	});
/** Puts an object near (dx, dz) from the child, or on the lake, and gives its id. */
const put = (page: Page, def: string, dx: number, dz: number, rot = 0) =>
	page.evaluate(
		([def, dx, dz, rot]) => {
			const { world, apply } = window.robi;
			const [x, y, z] = world.players.get('p1')!.pos.map(Math.floor);
			for (let r = 0; r < 6; r++)
				for (let i = -r; i <= r; i++)
					for (let k = -r; k <= r; k++) {
						const at = [x + Number(dx) + i, y, z + Number(dz) + k];
						const cmd = { t: 'placeObject', def, at, rot, size: 'M', colors: [] };
						if (apply(cmd).ok) return [...world.objects.keys()].at(-1)!;
					}
			return '';
		},
		[def, dx, dz, rot] as const
	);
async function open(page: Page, size = { width: 1280, height: 800 }) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.setViewportSize(size);
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs['build.ramp']);
	return errors;
}
const tapOn = async (page: Page, id: string) => {
	const at = await page.evaluate((id) => window.robi.renderer.screenOf(id), id);
	expect(at).not.toBeNull();
	await page.mouse.click(...at!);
};

test('a child gets into the car with a tap, drives with a tap and the keys, and gets out', async ({
	page
}) => {
	test.setTimeout(200_000);
	const errors = await open(page);
	const car = await put(page, 'car', 2, -3, 3);
	for (const [def, dx, dz] of [
		['cone', -3, -6],
		['cone', 0, -7],
		['ramp', 4, -8],
		['puddle', -1, -4]
	] as const)
		expect(await put(page, def, dx, dz)).not.toBe('');
	await page.waitForTimeout(800);
	await shot(page, 'things');
	await tapOn(page, car);
	await expect
		.poll(async () => (await me(page)).seat, { timeout: 20_000 })
		.toEqual({
			in: car,
			wheel: true
		});
	await expect(page.getByTestId('ride-out')).toBeVisible();
	await page.waitForTimeout(1200);
	await shot(page, 'car');
	const { pos } = await me(page);
	await page.mouse.click(700, 330);
	await expect
		.poll(async () => (await me(page)).pos.join() !== pos.join(), { timeout: 20_000 })
		.toBe(true);
	await page.keyboard.down('ArrowLeft');
	await page.waitForTimeout(900);
	await shot(page, 'turn');
	await page.keyboard.up('ArrowLeft');
	await page.waitForTimeout(1500);
	await page.getByTestId('ride-out').click();
	await expect(page.getByTestId('ride-out')).toHaveCount(0);
	expect((await me(page)).seat).toBeNull();
	await expect.poll(() => page.evaluate(() => window.robi.view.selected)).toBe(car); // 🎨 and 🗑️ are there
	await page.waitForTimeout(600);
	await shot(page, 'out');
	expect(errors).toEqual([]);
});

test('Kopp builds the challenges from the command builder, and a ramp throws the car up', async ({
	page
}) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	expect(
		await page.evaluate(() =>
			['ramp', 'cones', 'puddle'].every((id) => window.robi.view.thumbs[`build.${id}`])
		)
	).toBe(true);
	await page.getByTestId('face-kopp').click();
	await page.getByTestId('job-build').click();
	for (const thing of ['ramp', 'puddle'])
		await expect(page.getByTestId(`thing-${thing}`)).toBeAttached();
	await page.getByTestId('thing-cones').click();
	await expect(page.getByTestId('sentence')).toHaveText('Kopp paneb koonused ritta.');
	await page.getByTestId('builder-ok').click();
	await page.waitForTimeout(1000);
	await shot(page, 'order');
	await page.getByTestId('preview-ok').click();
	const cones = () =>
		page.evaluate(
			() => [...window.robi.world.objects.values()].filter((o) => o.defId === 'cone').length
		);
	await expect.poll(cones, { timeout: 120_000 }).toBe(4);
	await shot(page, 'cones');
	const car = await put(page, 'car', 1, 6);
	const ramp = await put(page, 'ramp', 1, -5);
	await page.evaluate((id) => window.robi.tapObject(id), car);
	await expect.poll(async () => (await me(page)).seat?.wheel, { timeout: 30_000 }).toBe(true);
	await page.evaluate((id) => void window.robi.apply({ t: 'tapObject', id }), ramp);
	let high = 0;
	for (let i = 0; i < 200 && high < 1.6; i++) {
		const y = (await me(page)).pos[1];
		high = Math.max(
			high,
			y - (await page.evaluate((id) => window.robi.world.objects.get(id)!.at[1], ramp))
		);
		await page.waitForTimeout(40);
	}
	await shot(page, 'jump');
	expect(high).toBeGreaterThan(1.5);
	expect(errors).toEqual([]);
});

test('a boat goes on the lake, on a phone too', async ({ page }) => {
	test.setTimeout(200_000);
	const errors = await open(page, { width: 844, height: 390 });
	const boat = await page.evaluate(() => {
		const { world, apply } = window.robi;
		const [px, , pz] = world.players.get('p1')!.pos;
		const lake: number[][] = [];
		for (let z = 0; z < 64; z++)
			for (let x = 0; x < 64; x++)
				if (world.blocks[x + 64 * (z + 64 * 2)] === 53) lake.push([x, z]);
		lake.sort((a, b) => Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz));
		for (const [x, z] of lake) {
			const cmd = { t: 'placeObject', def: 'boat', at: [x, 2, z], rot: 0, size: 'M', colors: [] };
			if (apply(cmd).ok) return [...world.objects.keys()].at(-1)!;
		}
		return '';
	});
	expect(boat).not.toBe('');
	await expect
		.poll(
			() =>
				page.evaluate((id) => {
					if (!window.robi.view.riding) window.robi.tapObject(id);
					return window.robi.view.riding;
				}, boat),
			{ timeout: 60_000, intervals: [3000] }
		)
		.toBe(true);
	await page.waitForTimeout(1000);
	await shot(page, 'boat');
	const { pos } = await me(page);
	for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) {
		await page.keyboard.down(key);
		await page.waitForTimeout(800);
		await page.keyboard.up(key);
	}
	await shot(page, 'boat-2');
	const now = await me(page);
	expect(now.pos).not.toEqual(pos);
	expect(now.pos[1]).toBe(pos[1]);
	await page.getByTestId('ride-out').click();
	await expect(page.getByTestId('ride-out')).toHaveCount(0);
	expect(errors).toEqual([]);
});
