import { expect, test, type Page } from '@playwright/test';

// Two of the family sail to the second island (sim/voyage/) from the island they share (lib/together.ts).

const LATER = 90_000;

test('one begins, both are there, and what the other finds is found for both', async ({
	browser
}) => {
	test.setTimeout(500_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const pages = [child, friend];
	const errors: string[] = [];
	const open = async (page: Page) => {
		page.on('pageerror', (err) => errors.push(err.message));
		await page.goto(`/?test&together&world=${world}`);
	};
	const ready = (page: Page) => page.waitForFunction(() => window.robi?.view.thumbs.voyage);
	await open(child);
	await ready(child);
	await open(friend);
	await friend.getByTestId('avatar-look-4').click({ timeout: LATER });
	await ready(friend);
	await expect
		.poll(() => child.evaluate(() => window.robi.world.players.size), { timeout: LATER })
		.toBe(2);

	await child.getByTestId('race-button').click();
	await child.getByTestId('voyage-card').click();
	await child.getByTestId('voyage-card').click();
	for (const page of pages)
		await expect(page.getByTestId('voyage')).toHaveAttribute('data-step', 'here', {
			timeout: LATER
		});
	await expect(child.getByTestId('voyage-leave')).toBeVisible();
	await expect(friend.getByTestId('voyage-leave')).toHaveCount(0); // it did not begin it

	await friend.evaluate(() => window.robi.apply({ t: 'walkTo', at: [45, 3, 37] }));
	for (const page of pages)
		await expect(page.getByTestId('secret-bridge')).toHaveAttribute('data-found', 'true', {
			timeout: LATER
		});
	await child.screenshot({ path: 'test-results/voyage/two-child.png' });

	await child.getByTestId('voyage-leave').click();
	for (const page of pages)
		await expect(page.getByTestId('voyage')).toHaveCount(0, { timeout: LATER });
	const [a, b] = await Promise.all(
		pages.map((page) => page.evaluate(() => [...window.robi.world.blocks].join('')))
	);
	expect(a === b).toBe(true);
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});
