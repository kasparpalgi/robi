import { expect, test, type Page } from '@playwright/test';

// Two of the family in the adventure (sim/quest/) at the same time, on the island they share (lib/together.ts).

const LATER = 60_000;
async function open(page: Page, world: string, errors: string[]) {
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/?test&life&together&world=${world}`);
}
const ready = (page: Page) => page.waitForFunction(() => window.robi?.view.thumbs.quest);
const quest = (page: Page) =>
	page.evaluate(() => {
		const { quest, album } = window.robi.world;
		const { animals = [], step, stars = [] } = quest ?? {};
		return {
			step,
			stars: stars.map((s) => s.at.join()),
			kinds: animals.map((a) => a.kind),
			clean: animals.filter((a) => a.by).map((a) => [a.kind, a.by]),
			friends: album.friends
		};
	});

test('two wash the animals on the island they share, and both have the same friends', async ({
	browser
}) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const errors: string[] = [];
	await open(child, world, errors);
	await ready(child);
	await open(friend, world, errors);
	await friend.getByTestId('avatar-look-4').click({ timeout: LATER });
	await ready(friend);
	await expect
		.poll(() => child.evaluate(() => window.robi.world.players.size), { timeout: LATER })
		.toBe(2);

	// The friend begins it. It is on both screens, with one animal more, and only the friend has ✖.
	await friend.getByTestId('race-button').click();
	await friend.getByTestId('quest-card').click();
	await friend.getByTestId('quest-card').click();
	for (const page of [child, friend])
		await expect(page.getByTestId('quest')).toHaveAttribute('data-step', 'find', {
			timeout: LATER
		});
	expect((await quest(child)).kinds).toHaveLength(5);
	expect(await quest(friend)).toEqual(await quest(child));
	await expect(friend.getByTestId('quest-leave')).toBeVisible();
	await expect(child.getByTestId('quest-leave')).toHaveCount(0);

	// Both press 💦, and each washes another animal.
	const press = async (page: Page) => {
		if (await page.evaluate(() => window.robi.view.quest?.washes)) return;
		await page
			.getByTestId('quest-wash')
			.click({ timeout: 2000 })
			.catch(() => {});
	};
	let shot = false;
	const washers = async () => {
		await Promise.all([press(child), press(friend)]);
		const now = await quest(child);
		if (now.clean.length && !shot) {
			shot = true;
			await child.screenshot({ path: 'test-results/quest/two.png' });
		}
		return [...new Set(now.clean.map(([, by]) => by))].sort();
	};
	await expect.poll(washers, { timeout: 200_000, intervals: [300] }).toEqual(['p1', 'p2']);
	await expect
		.poll(async () => (await quest(friend)).friends, { timeout: LATER })
		.toEqual((await quest(child)).friends);

	// ✖ on one computer ends it on both. The animals that are clean stay.
	await friend.getByTestId('quest-leave').click();
	for (const page of [child, friend]) {
		await expect(page.getByTestId('quest')).toHaveCount(0, { timeout: LATER });
		const { friends } = await quest(page);
		const live = await page.evaluate(() => window.robi.world.animals.map((a) => a.kind));
		expect(friends.length).toBeGreaterThanOrEqual(2);
		for (const kind of friends) expect(live).toContain(kind);
	}
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});
