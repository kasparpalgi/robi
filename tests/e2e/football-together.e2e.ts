import { expect, test, type Page } from '@playwright/test';

// Two of the family play football (sim/match/) on the island they share (lib/together.ts).

const LATER = 60_000;
async function open(page: Page, world: string, errors: string[]) {
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/?test&together&world=${world}`);
}
const ready = (page: Page) => page.waitForFunction(() => window.robi?.view.thumbs.match);
type Seen = Window & { seen: Record<number, string> };

test('two play on one field, and the ball is in the same place for both', async ({ browser }) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const pages = [child, friend];
	const errors: string[] = [];
	await open(child, world, errors);
	await ready(child);
	await open(friend, world, errors);
	await friend.getByTestId('avatar-look-4').click({ timeout: LATER });
	await ready(friend);
	await expect
		.poll(() => child.evaluate(() => window.robi.world.players.size), { timeout: LATER })
		.toBe(2);

	// Each page writes down where the ball is, by the match's own clock.
	for (const page of pages)
		await page.evaluate(() => {
			const seen: Record<number, string> = ((window as unknown as Seen).seen = {});
			const look = () => {
				const { match } = window.robi.world;
				if (match)
					seen[match.time] = JSON.stringify([
						match.ball.pos.map((v) => Math.round(v * 1000)),
						match.goals
					]);
				requestAnimationFrame(look);
			};
			look();
		});

	await friend.getByTestId('race-button').click();
	await friend.getByTestId('match-card').click();
	await friend.getByTestId('match-card').click();
	for (const page of pages)
		await expect(page.getByTestId('match')).toHaveAttribute('data-step', 'play', {
			timeout: LATER
		});
	await expect(friend.getByTestId('match-leave')).toBeVisible();
	await expect(child.getByTestId('match-leave')).toHaveCount(0);
	const sides = await child.evaluate(() =>
		['p1', 'p2'].map((id) => window.robi.world.match!.mates.find((m) => m.id === id)!.side)
	);
	expect(sides.sort()).toEqual([0, 1]);

	let shots = 0;
	const press = async () => {
		await Promise.all(
			pages.map((page) =>
				page
					.getByTestId('match-kick')
					.click({ timeout: 1000 })
					.catch(() => {})
			)
		);
		if (++shots === 4) {
			await child.screenshot({ path: 'test-results/football/two-child.png' });
			await friend.screenshot({ path: 'test-results/football/two-friend.png' });
		}
		return child.evaluate(() => window.robi.world.match?.step ?? 'over');
	};
	await expect.poll(press, { timeout: 250_000, intervals: [200] }).toBe('over');
	for (const page of pages)
		await expect(page.getByTestId('match')).toHaveCount(0, { timeout: LATER });

	const [a, b] = await Promise.all(
		pages.map((page) => page.evaluate(() => (window as unknown as Seen).seen))
	);
	const both = Object.keys(a).filter((t) => t in b);
	expect(both.length).toBeGreaterThan(100);
	expect(both.filter((t) => a[Number(t)] !== b[Number(t)])).toEqual([]);
	const blocks = () =>
		window.robi.world.blocks.reduce((sum, v, i) => (sum * 31 + v * (i + 1)) % 1_000_003, 0);
	expect(await friend.evaluate(blocks)).toBe(await child.evaluate(blocks));
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});
