import { expect, test, type Page } from '@playwright/test';

// The rally against a friend on another computer: each brings the car that they chose in the garage, and the one who asks the road.

const race = (page: Page) =>
	page.evaluate(() => {
		const { race } = window.robi.world;
		return race && { step: race.step, road: race.road, cars: race.cars };
	});
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.reduce((hash, b) => (hash * 31 + b) | 0, 0));

test('both see the car that the other one has chosen, on the road of the one who asked', async ({
	browser
}) => {
	test.setTimeout(600_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const contexts = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await contexts[0].newPage(), await contexts[1].newPage()];
	const errors: string[] = [];
	for (const page of [child, friend]) page.on('pageerror', (e) => errors.push(e.message));
	await child.goto(`/?test&together&world=${world}`);
	await child.waitForFunction(() => window.robi?.world);
	await child.evaluate(() => window.robi.save());
	await friend.goto(`/?test&together&world=${world}&visit`);
	await friend.getByTestId('avatar-look-4').click({ timeout: 60_000 });
	await friend.waitForFunction(() => window.robi?.world);
	const before = await blocks(child);

	await child.getByTestId('race-button').click();
	await child.getByTestId('against-friend').click();
	await child.getByTestId('race-rally').click();
	await child.getByTestId('race-rally').click();
	await child.getByTestId('car-truck').click();
	await child.getByTestId('car-color-9').click();
	await child.getByTestId('road-desert').click();
	await child.getByTestId('garage-start').click();
	await expect(child.getByTestId('friend-waiting')).toBeVisible();

	// ✔ leads to the garage. Taken back meanwhile, it is gone.
	await friend.getByTestId('friend-yes').click();
	await expect(friend.getByTestId('garage')).toBeVisible();
	await expect(friend.getByTestId('road-snow')).toHaveCount(0);
	await child.getByTestId('friend-no').click();
	await expect(friend.getByTestId('garage')).toHaveCount(0);

	await child.getByTestId('race-button').click();
	await child.getByTestId('race-rally').click();
	if (await child.getByTestId('garage').isHidden()) await child.getByTestId('race-rally').click();
	await child.getByTestId('garage-start').click();
	await friend.getByTestId('friend-yes').click();
	await friend.getByTestId('car-racer').click();
	await friend.getByTestId('car-color-4').click();
	await friend.getByTestId('garage-start').click();

	const [truck, racer] = [
		{ kind: 'truck', color: 9 },
		{ kind: 'racer', color: 4 }
	];
	for (const page of [child, friend])
		await expect.poll(async () => (await race(page))?.step, { timeout: 120_000 }).toBe('run');
	expect(await race(child)).toMatchObject({ road: 'desert', cars: [truck, racer] });
	expect(await race(friend)).toMatchObject({ road: 'desert', cars: [racer, truck] });
	await friend.keyboard.down('ArrowUp');
	await expect(child.getByTestId('race-bar-1')).toHaveAttribute('data-done', '1', {
		timeout: 60_000
	});
	await child.screenshot({ path: 'test-results/together/rally-child.png' });
	await friend.screenshot({ path: 'test-results/together/rally-friend.png' });
	await friend.keyboard.up('ArrowUp');
	await child.getByTestId('race-leave').click();
	await expect.poll(() => race(friend)).toBeNull();
	expect(await blocks(child)).toBe(before);
	expect(errors).toEqual([]);
	for (const c of contexts) await c.close();
});
