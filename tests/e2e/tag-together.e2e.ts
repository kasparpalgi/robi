import { expect, test, type Page } from '@playwright/test';

// Two of the family play tag (sim/tag/) on the island they share (lib/together.ts).

const LATER = 60_000;
type Seen = Window & { seen: Record<number, string> };

test('two pages agree on who is caught', async ({ browser }) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const pages = [child, friend];
	const errors: string[] = [];
	const open = async (page: Page) => {
		page.on('pageerror', (err) => errors.push(err.message));
		await page.goto(`/?test&together&world=${world}`);
	};
	const ready = (page: Page) => page.waitForFunction(() => window.robi?.view.thumbs.tag);
	await open(child);
	await ready(child);
	await open(friend);
	await friend.getByTestId('avatar-look-4').click({ timeout: LATER });
	await ready(friend);
	await expect
		.poll(() => child.evaluate(() => window.robi.world.players.size), { timeout: LATER })
		.toBe(2);

	// Each page writes down who is in jam and where everybody is, by the round's own clock.
	for (const page of pages)
		await page.evaluate(() => {
			const seen: Record<number, string> = ((window as unknown as Seen).seen = {});
			const look = () => {
				const { tag, robots, players } = window.robi.world;
				const at = [...robots, ...players.values()].map((r) =>
					r.pos.map((v) => Math.round(v * 1000))
				);
				if (tag) seen[tag.time] = JSON.stringify([tag.mates.map((m) => m.jam), at]);
				requestAnimationFrame(look);
			};
			look();
		});

	await friend.getByTestId('race-button').click();
	await friend.getByTestId('tag-card').click();
	await friend.getByTestId('tag-card').click();
	for (const page of pages)
		await expect(page.getByTestId('tag')).toHaveAttribute('data-step', 'play', { timeout: LATER });
	await expect(friend.getByTestId('tag-leave')).toBeVisible();
	await expect(child.getByTestId('tag-leave')).toHaveCount(0);
	await expect(child.getByTestId('tag-chase')).toHaveCount(0); // the friend is in jam

	let shots = 0;
	const press = async () => {
		for (const page of pages) {
			const chase = page.getByTestId('tag-chase');
			if (await chase.count()) await chase.click({ timeout: 1000 }).catch(() => {});
		}
		if (++shots === 6) await child.screenshot({ path: 'test-results/tag/two-child.png' });
		return child.evaluate(() => window.robi.world.tag?.step ?? 'over');
	};
	await expect.poll(press, { timeout: 250_000, intervals: [200] }).toBe('over');
	for (const page of pages)
		await expect(page.getByTestId('tag')).toHaveCount(0, { timeout: LATER });

	const [a, b] = await Promise.all(
		pages.map((page) => page.evaluate(() => (window as unknown as Seen).seen))
	);
	const both = Object.keys(a).filter((t) => t in b);
	expect(both.length).toBeGreaterThan(50);
	expect(both.filter((t) => a[Number(t)] !== b[Number(t)])).toEqual([]);
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});
