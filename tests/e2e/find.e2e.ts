import { expect, test, type Browser, type Page } from '@playwright/test';
import { ROUND, wordOf } from '#lib/shared/find.ts';
import { catalog } from '#lib/sim/catalog/index.ts';

// "Loe ja leia" on two computers: one reads the word, and the other finds the thing (input/findTool.ts).

const SLOW = 120_000; // ms: software WebGL
const defOfWord = (word: string) => Object.values(catalog).find((d) => wordOf(d) === word)!.id;
const things = (page: Page) =>
	page.evaluate(() =>
		[...window.robi.world.objects.values()]
			.filter((o) => o.id.startsWith('find-'))
			.map(({ id, defId }) => ({ id, defId }))
	);
/** The island: its objects, and the blocks as one number. */
const island = (page: Page) =>
	page.evaluate(() => {
		const { objects, blocks } = window.robi.world;
		const sum = blocks.reduce((n, b, i) => (n + b * (i % 9973)) % 1_000_000_007, 0);
		return JSON.stringify([[...objects.values()], sum]);
	});

/** The child, and somebody who comes to the same island. The child asks, and the other one says yes. */
async function begin(browser: Browser, visit = '') {
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const errors: string[] = [];
	for (const page of [child, friend]) page.on('pageerror', (e) => errors.push(e.message));
	await child.goto(`/?test&together&world=${world}`);
	await child.waitForFunction(() => window.robi?.world);
	await friend.goto(`/?test&together&world=${world}${visit}`);
	await friend.getByTestId('avatar-look-4').click({ timeout: SLOW });
	await friend.waitForFunction(() => window.robi?.world);
	const before = [await island(child), await island(friend)];
	await child.getByTestId('race-button').click();
	await child.getByTestId('find-card').click({ timeout: SLOW });
	await child.screenshot({ path: 'test-results/find/card.png' });
	await child.getByTestId('find-card').click();
	await expect(child.getByTestId('friend-waiting')).toBeVisible();
	await expect(friend.getByTestId('friend-invite')).toBeVisible({ timeout: SLOW });
	await friend.screenshot({ path: 'test-results/find/invite.png' });
	await friend.getByTestId('friend-yes').click();
	return { child, friend, errors, before, close: () => Promise.all([one.close(), two.close()]) };
}

/** Turns the camera until a thing can be tapped, and taps it. */
async function tap(page: Page, id: string) {
	const seen = () =>
		page.evaluate((id) => {
			const at = window.robi.renderer.screenOf(id);
			const free = at && document.elementFromPoint(...at)?.tagName === 'CANVAS';
			return free && window.robi.renderer.pickObject(...at) === id ? at : null;
		}, id);
	for (let i = 0; i < 80; i++) {
		const at = await seen();
		if (at) return page.mouse.click(...at);
		await page.keyboard.press('d', { delay: 120 });
	}
	throw new Error(`${id} is nowhere to be seen`);
}

test('one reads and the other finds, by turns, and the island is as it was', async ({
	browser
}) => {
	test.setTimeout(900_000);
	const { child, friend, errors, before, close } = await begin(browser);
	for (let n = 0; n < ROUND; n++) {
		const [reader, finder] = n % 2 ? [friend, child] : [child, friend];
		await expect(reader.getByTestId('find-word')).toBeVisible({ timeout: SLOW });
		await expect(finder.getByTestId('find-seek')).toBeVisible({ timeout: SLOW });
		const word = (await reader.locator('[data-testid=find-word] .letters').innerText()).replace(/\s/g, ''); // prettier-ignore
		const def = defOfWord(word);

		// The reader has no picture of the thing, and the finder has not got the word.
		expect(await things(reader)).toEqual([]);
		const pictured = await reader.evaluate(
			(def) => document.body.innerHTML.includes(window.robi.view.thumbs[def]),
			def
		);
		expect(pictured).toBe(false);
		await expect(finder.getByTestId('find-word')).toHaveCount(0);
		const all = await finder.evaluate(
			// Without the pictures: their data can spell any short word by chance.
			() =>
				document.body.innerHTML.replace(/data:image[^"]*/g, '') +
				JSON.stringify(window.robi.view.find)
		);
		expect(all.toUpperCase()).not.toContain(word);
		const choice = await things(finder);
		expect(choice.length).toBeGreaterThanOrEqual(3);

		if (n === 1) {
			// Two wrong ones, and the first letter is over the right one.
			for (const { id } of choice.filter((t) => t.defId !== def).slice(0, 2)) await tap(finder, id);
			await expect(finder.getByTestId('find-help')).toHaveText(word[0], { timeout: SLOW });
			await finder.screenshot({ path: 'test-results/find/help.png' });
		}
		if (n < 2) {
			await reader.screenshot({ path: `test-results/find/read${n}.png` });
			await finder.screenshot({ path: `test-results/find/seek${n}.png` });
		}
		await tap(finder, choice.find((t) => t.defId === def)!.id);
		const found = (page: Page) => expect(page.getByTestId('find-bar'));
		for (const page of [reader, finder])
			await found(page).toHaveAttribute('data-found', String(n + 1), { timeout: SLOW });
		if (!n) await finder.screenshot({ path: 'test-results/find/cheer.png' });
	}
	for (const page of [child, friend])
		await expect(page.getByTestId('find-over')).toBeVisible({ timeout: SLOW });
	await child.screenshot({ path: 'test-results/find/over.png' });
	for (const page of [child, friend]) {
		await page.getByTestId('find-leave').click();
		await expect(page.getByTestId('build-button')).toBeVisible();
		await expect.poll(() => things(page), { timeout: SLOW }).toEqual([]);
	}
	expect([await island(child), await island(friend)]).toEqual(before);
	expect(errors).toEqual([]);
	await close();
});

test('when a guest goes in the middle, the child has a kind line and the island', async ({
	browser
}) => {
	test.setTimeout(400_000);
	const { child, friend, errors, before, close } = await begin(browser, '&visit');
	await expect(child.getByTestId('find-word')).toBeVisible({ timeout: SLOW });
	await expect(friend.getByTestId('find-seek')).toBeVisible({ timeout: SLOW });
	await friend.close();
	await expect(child.getByTestId('bubble')).toContainText('Sõber pidi ära minema', {
		timeout: SLOW
	});
	await child.screenshot({ path: 'test-results/find/left.png' });
	await expect(child.getByTestId('find-bar')).toHaveCount(0);
	await expect(child.getByTestId('build-button')).toBeVisible();
	expect(await island(child)).toBe(before[0]);
	expect(errors).toEqual([]);
	await close();
});
