import { expect, test, type Page } from '@playwright/test';

// Two of the family in one car (sim/drive/), on the island they share (lib/together.ts): one drives, the other washes the animals.

const LATER = 60_000;
type Seen = Window & { seen: Record<number, string> };
const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/ride/${name}.png` });
const seats = (page: Page) =>
	page.evaluate(() => [...window.robi.world.players.values()].map((p) => p.seat?.wheel ?? null));

test('one drives and the other one washes, and the driver can leave', async ({ browser }) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const pages = [child, friend];
	const errors: string[] = [];
	const open = async (page: Page) => {
		page.on('pageerror', (err) => errors.push(err.message));
		await page.goto(`/?test&life&together&world=${world}`);
	};
	const ready = (page: Page) => page.waitForFunction(() => window.robi?.view.thumbs.quest);
	await open(child);
	await ready(child);
	await open(friend);
	await friend.getByTestId('avatar-look-4').click({ timeout: LATER });
	await ready(friend);
	await expect
		.poll(() => child.evaluate(() => window.robi.world.players.size), { timeout: LATER })
		.toBe(2);

	// A car on a free spot near the two.
	const car = await child.evaluate(async () => {
		const { world, apply } = window.robi;
		const [x, y, z] = world.players.get('p1')!.pos.map(Math.floor);
		for (let dz = 1; dz < 9; dz++)
			for (const dx of [0, 1, -1, 2, -2, 3, -3]) {
				const at = [x + dx, y, z + dz];
				const cmd = { t: 'placeObject', def: 'car', at, rot: 0, size: 'M', colors: [] };
				if ((await apply(cmd)).ok)
					return [...world.objects.values()].filter((o) => o.defId === 'car').at(-1)!.id;
			}
		return '';
	});
	expect(car).not.toBe('');
	for (const [i, page] of pages.entries()) {
		await expect
			.poll(
				() =>
					page.evaluate((id) => {
						if (window.robi.world.objects.has(id)) window.robi.tapObject(id);
						return Boolean([...window.robi.world.trips].length && window.robi.view.riding);
					}, car),
				{ timeout: LATER, intervals: [2000] }
			)
			.toBe(true);
		await expect(page.getByTestId('ride-out')).toBeVisible();
		await expect.poll(() => seats(page), { timeout: LATER }).toEqual([true, i ? false : null]);
	}
	await expect.poll(() => seats(child), { timeout: LATER }).toEqual([true, false]);
	await shot(child, 'two');

	// Each page writes down where the car and the two in it are, by the island's own clock.
	for (const page of pages)
		await page.evaluate(() => {
			const seen: Record<number, string> = ((window as unknown as Seen).seen = {});
			const look = () => {
				const { trips, players, time } = window.robi.world;
				seen[time] = JSON.stringify([
					trips.map((t) => [t.pos, t.v]),
					[...players.values()].map((p) => [p.pos, p.seat])
				]);
				requestAnimationFrame(look);
			};
			look();
		});
	const at = (page: Page) => page.evaluate(() => window.robi.world.trips[0]?.pos);
	const start = (await at(child))!;
	await child
		.locator('canvas')
		.first()
		.focus()
		.catch(() => {});
	for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown']) {
		await child.keyboard.down(key);
		await child.waitForTimeout(1500);
		if (key === 'ArrowRight') await Promise.all([shot(child, 'driver'), shot(friend, 'beside')]);
		await child.keyboard.up(key);
	}
	expect(await at(child)).not.toEqual(start);
	await child.waitForTimeout(1500);
	const [a, b] = await Promise.all(
		pages.map((page) => page.evaluate(() => (window as unknown as Seen).seen))
	);
	const same = Object.keys(a).filter((t) => t in b);
	expect(same.length).toBeGreaterThan(10);
	expect(same.filter((t) => a[Number(t)] !== b[Number(t)])).toEqual([]);

	// 🫐: the driver's 💦 drives to the animals, and the one beside washes them.
	await child.getByTestId('race-button').click();
	await child.getByTestId('quest-card').click();
	await child.getByTestId('quest-card').click();
	for (const page of pages)
		await expect(page.getByTestId('quest')).toHaveAttribute('data-step', 'find', {
			timeout: LATER
		});
	expect(await seats(friend)).toEqual([true, false]);
	let taken = false;
	const washed = async () => {
		for (const page of pages)
			await page
				.getByTestId('quest-wash')
				.click({ timeout: 2000 })
				.catch(() => {});
		const near = await friend.evaluate(() => {
			const { quest, players } = window.robi.world;
			const [x, , z] = players.get('p2')!.pos;
			return quest?.animals.some((q) => q.jam && Math.hypot(q.pos[0] - x, q.pos[2] - z) < 4);
		});
		if (near && !taken) {
			taken = true;
			await shot(friend, 'hose');
		}
		return child.evaluate(() => [
			...new Set(window.robi.world.quest!.animals.map((q) => q.by).filter(Boolean))
		]);
	};
	await expect.poll(washed, { timeout: 200_000, intervals: [500] }).toEqual(['p2']);

	// The driver closes the game. The other one sits in a car that stands, and gets out.
	await child.keyboard.down('ArrowUp');
	await child.waitForTimeout(400);
	await one.close();
	await friend.waitForTimeout(4000);
	const stood = await at(friend);
	await friend.waitForTimeout(1500);
	expect(await at(friend)).toEqual(stood);
	await friend.getByTestId('ride-out').click();
	await expect(friend.getByTestId('ride-out')).toHaveCount(0, { timeout: LATER });
	expect(await friend.evaluate(() => window.robi.world.trips.length)).toBe(0);
	expect(errors).toEqual([]);
	await two.close();
});
