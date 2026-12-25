import { expect, test } from '@playwright/test';

// Rock, paper, scissors against Piilu (input/handsTool.ts), with the network gone.

test('against Piilu without a network: up to three wins, again, and back to the island', async ({
	page,
	context
}) => {
	test.setTimeout(400_000);
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs['robot.piilu']);
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge-close')).toBeInViewport({ ratio: 1 });
	await page.getByTestId('hands-card').click();
	await page.screenshot({ path: 'test-results/hands/card.png' });
	await context.setOffline(true);
	await page.getByTestId('hands-card').click();

	const hands = page.getByTestId('hands');
	await expect(hands).toHaveAttribute('data-step', 'choose');
	await expect(page.getByTestId('build-button')).toHaveCount(0);
	await page.screenshot({ path: 'test-results/hands/choose.png' });
	const seen = new Set<string>();
	for (let n = 0; n < 40; n++) {
		await page.getByTestId('hands-rock').click();
		await expect(hands).toHaveAttribute('data-step', 'show', { timeout: 60_000 });
		await expect(page.getByTestId('hands-side-0')).toHaveAttribute('data-hand', 'rock');
		const theirs = (await page.getByTestId('hands-side-1').getAttribute('data-hand'))!;
		if (!seen.has(theirs)) {
			seen.add(theirs);
			await page.waitForTimeout(1500); // a tie: both have fallen over
			await page.screenshot({ path: `test-results/hands/rock-${theirs}.png` });
		}
		await expect(hands).toHaveAttribute('data-step', /choose|over/, { timeout: 60_000 });
		if ((await hands.getAttribute('data-step')) === 'over') break;
	}
	const wins = await page.evaluate(() => window.robi.view.hands!.wins);
	expect(Math.max(...wins)).toBe(3);
	await page.screenshot({ path: 'test-results/hands/over.png' });
	await page.getByTestId('hands-again').click();
	await expect(hands).toHaveAttribute('data-step', 'choose');
	await page.setViewportSize({ width: 740, height: 360 }); // a phone on its side
	for (const id of ['hands-rock', 'hands-scissors', 'hands-leave', 'hands-side-1'])
		await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
	await page.screenshot({ path: 'test-results/hands/phone.png' });
	await page.getByTestId('hands-leave').click();
	await expect(hands).toHaveCount(0);
	await expect(page.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
});
