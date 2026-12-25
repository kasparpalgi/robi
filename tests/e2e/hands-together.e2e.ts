import { expect, test, type Page } from '@playwright/test';

// Rock, paper, scissors between the child and a guest on another computer (input/handsTool.ts).

const SLOW = 120_000; // ms: software WebGL
const HANDS = 'hands';

test('the child and a guest choose without seeing each other, and one goes', async ({
	browser
}) => {
	test.setTimeout(600_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, guest] = [await one.newPage(), await two.newPage()];
	const errors: string[] = [];
	for (const page of [child, guest]) page.on('pageerror', (e) => errors.push(e.message));
	await child.goto(`/?test&together&world=${world}`);
	await child.waitForFunction(() => window.robi?.world);
	await guest.goto(`/?test&together&world=${world}&visit`);
	await guest.getByTestId('avatar-look-4').click({ timeout: SLOW });
	await guest.waitForFunction(() => window.robi?.world);

	// The guest asks, and the child says yes.
	await guest.getByTestId('race-button').click();
	await guest.getByTestId('against-friend').click({ timeout: SLOW });
	await guest.getByTestId('hands-card').click();
	await guest.screenshot({ path: 'test-results/hands/card-friend.png' });
	await guest.getByTestId('hands-card').click();
	await expect(child.getByTestId('friend-invite')).toBeVisible({ timeout: SLOW });
	await child.screenshot({ path: 'test-results/hands/invite.png' });
	await child.getByTestId('friend-yes').click();
	const step = (page: Page, now: string) =>
		expect(page.getByTestId(HANDS)).toHaveAttribute('data-step', now, { timeout: SLOW });
	for (const page of [child, guest]) await step(page, 'choose');

	// Only one has chosen: the other page has nothing of it.
	await guest.getByTestId('hands-paper').click();
	await step(guest, 'wait');
	await child.waitForTimeout(1000);
	const known = await child.evaluate(() => window.robi.view.hands);
	expect(known).toMatchObject({ step: 'choose', hands: [null, null] });
	await guest.screenshot({ path: 'test-results/hands/wait.png' });
	await child.getByTestId('hands-scissors').click();
	for (const [page, mine, theirs] of [
		[child, 'scissors', 'paper'],
		[guest, 'paper', 'scissors']
	] as const)
		await page.waitForFunction(
			([a, b]) => {
				const hands = window.robi.view.hands!;
				return hands.n === 1 || (hands.hands[0] === a && hands.hands[1] === b);
			},
			[mine, theirs],
			{ timeout: SLOW }
		);
	for (const page of [child, guest]) await step(page, 'choose');
	const wins = (page: Page) => page.evaluate(() => window.robi.view.hands!.wins);
	expect([await wins(child), await wins(guest)]).toEqual([
		[1, 0],
		[0, 1]
	]);

	await guest.getByTestId('hands-leave').click();
	await expect(child.getByTestId('bubble')).toContainText('Sõber pidi ära minema', {
		timeout: SLOW
	});
	await expect(child.getByTestId(HANDS)).toHaveCount(0);
	await expect(child.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
	await Promise.all([one.close(), two.close()]);
});
