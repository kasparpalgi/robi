import { expect, test, type Page } from '@playwright/test';

// 🛠️: an older child talks with Kopp about the game itself, says ✔ to a task, and gets the new game when it is there.
// The server's answers are made up here: what it does with a task is in src/lib/server/maker.test.ts.

const SAY = ['Turbonupp? Mu poldid lähevad juba kuumaks!', 'Kas panen selle töösse?'];

async function open(page: Page) {
	const sent: unknown[] = [];
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	let made = false;
	await page.route('**/api/maker', (route) => {
		const method = route.request().method();
		if (method === 'GET')
			return route.fulfill({ json: made ? [{ title: 'Turbonupp', state: 'waiting' }] : [] });
		sent.push(route.request().postDataJSON());
		if (method === 'PUT')
			return ((made = true), route.fulfill({ json: { line: 'kopp.makerSent' } }));
		return route.fulfill({ json: { say: SAY, offer: { id: 'x', title: 'Turbonupp' } } });
	});
	await page.route('**/api/tts?*', (route) =>
		route.fulfill({ path: 'tests/fixtures/speech/tower.wav', contentType: 'audio/wav' })
	);
	await page.goto('/?test&ai&maker');
	await page.waitForFunction(() => Object.keys(window.robi?.view.thumbs ?? {}).length > 0);
	return { sent, errors };
}

test('a typed wish becomes a task after ✔, and the keys write instead of walking', async ({
	page
}) => {
	test.setTimeout(120_000); // software WebGL: every click waits for slow frames
	const { sent, errors } = await open(page);
	const at = () => page.evaluate(() => [...window.robi.world.players.get('p1')!.pos]);
	const before = await at();
	await page.getByTestId('maker-button').click();
	await page.getByTestId('maker-text').pressSequentially('sad wasd turbo');
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('maker-offer')).toContainText('Turbonupp');
	await expect(page.getByTestId('maker-card')).toContainText(SAY.join(' '));
	await page.evaluate(() => void (window.robi.view.mic = true)); // for the picture: 🎤 is beside the box
	await page.screenshot({ path: 'test-results/maker-card.png' });
	expect(await at()).toEqual(before);
	await page.getByTestId('maker-yes').click();
	await expect(page.getByTestId('maker-asked')).toContainText('⏳ Turbonupp');
	await expect(page.getByTestId('maker-offer')).toHaveCount(0);
	expect(sent).toEqual([
		{ who: '', said: [{ by: 'child', text: 'sad wasd turbo' }] },
		{ who: '', id: 'x' }
	]);
	await page.keyboard.press('Escape');
	await expect(page.getByTestId('maker-card')).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('without the switch there is no 🛠️, and the server lets nobody in', async ({
	page,
	request
}) => {
	await page.goto('/?test&ai');
	await expect(page.getByTestId('race-button')).toBeVisible();
	await expect(page.getByTestId('maker-button')).toHaveCount(0);
	const said = [{ by: 'child', text: 'Tere' }];
	expect((await request.post('/api/maker', { data: { who: 'k1', said } })).status()).toBe(403);
	expect((await request.post('/api/maker', { data: { said } })).status()).toBe(400);
	expect(await (await request.get('/api/maker')).json()).toEqual([]);
});

test('a newer game opens by itself, but not while something is open', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	let asked = 0;
	await page.route(
		'**/_app/version.json',
		(route) => (asked++, route.fulfill({ json: { version: 'newer' } })),
		{ times: 1 }
	);
	await page.evaluate(() => Object.assign(window, { old: true }));
	await page.getByTestId('maker-button').click();
	await page.evaluate(() => window.dispatchEvent(new Event('focus')));
	await expect.poll(() => asked).toBe(1);
	await page.waitForTimeout(6000); // Kopp has said hello
	expect(await page.evaluate(() => 'old' in window)).toBe(true);
	await page.getByTestId('maker-close').click();
	await expect
		.poll(() => page.evaluate(() => 'old' in window).catch(() => true), { timeout: 30_000 })
		.toBe(false);
	await expect(page.getByTestId('maker-button')).toBeVisible();
});
