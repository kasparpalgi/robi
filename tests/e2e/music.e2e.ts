import { expect, test, type Page } from '@playwright/test';

// A song plays while the child has not chosen who they are. Chrome allows no sound before the first tap.

test.use({ viewport: { width: 900, height: 600 } });

const music = (page: Page) => page.getByTestId('music');
const at = (page: Page) =>
	music(page).evaluate((a: HTMLAudioElement) => (a.paused || a.error ? -1 : a.currentTime));

test('each visit has the next song, from the first tap until the choice', async ({ page }) => {
	test.setTimeout(240_000);
	const songs: (string | null)[] = [];
	for (let visit = 0; visit < 4; visit++) {
		await page.goto('/?test&intro');
		await expect(page.getByTestId('music-waits')).toBeVisible();
		if (!visit) await page.screenshot({ path: 'test-results/music-waits.png' });
		await page.getByTestId('avatar-color-3').click();
		await expect.poll(() => at(page), { timeout: 30_000 }).toBeGreaterThan(1.5);
		await expect(page.getByTestId('music-waits')).toHaveCount(0);
		songs.push(await music(page).getAttribute('src'));
	}
	expect(new Set(songs).size).toBe(3);
	expect(songs[3]).toBe(songs[0]);

	const player = (await music(page).elementHandle())!;
	await page.getByTestId('avatar-look-1').click();
	await page.waitForFunction(() => window.robi?.world);
	await expect(music(page)).toHaveCount(0);
	expect(await player.evaluate((a) => (a as HTMLAudioElement).paused)).toBe(true);
});
