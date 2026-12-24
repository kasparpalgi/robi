import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// ✨: a wish in the child's own words → gears over the robot → a see-through build → ✔ → built, or an
// answer. The model's replies are recorded ones, and so is the sound of the new lines.

const recorded = (name: string) =>
	JSON.parse(readFileSync(`tests/fixtures/ai/${name}.json`, 'utf8')) as { say: string };
const WISH = 'Ehita mulle suur puumaja, kus on bassein ja kolm liumäge';
const TALK = 'Mulle meeldib kollane. Mis värvi torni ehitame?';

interface Lines {
	shown: Set<string>; // the AI's lines that were in a bubble
	spoken: Set<string>; // the texts the voice server was asked for
}
let lines: Lines;

async function open(page: Page) {
	lines = { shown: new Set(), spoken: new Set() };
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.route('**/api/ai/plan', async (route) => {
		const { text } = route.request().postDataJSON() as { text: string };
		await new Promise((r) => setTimeout(r, 1500)); // time to see the gears
		const plan = recorded(text.includes('lendavat') ? 'flying-car' : 'treehouse');
		await route.fulfill({ json: { plan, source: 'ai' } });
	});
	await page.route('**/api/ai/talk', (route) => route.fulfill({ json: { say: TALK } }));
	await page.route('**/api/tts?*', (route) => {
		lines.spoken.add(new URL(route.request().url()).searchParams.get('text')!);
		return route.fulfill({ path: 'tests/fixtures/speech/tower.wav', contentType: 'audio/wav' });
	});
	// Every new line has the 💬 icon: a line of the bank has pictures of its own.
	await page.exposeFunction('sawLine', (text: string) => lines.shown.add(text));
	await page.addInitScript(() =>
		setInterval(() => {
			const [icons, text] = document.querySelectorAll('[data-testid="bubble"] span');
			if (icons?.textContent === '💬')
				(window as unknown as { sawLine(t: string): void }).sawLine(text.textContent!);
		}, 50)
	);
	await page.goto('/?test&ai');
	await page.waitForFunction(() => Object.keys(window.robi?.view.thumbs ?? {}).length > 0);
	return errors;
}
/** What the child says (or the parent types), and Kopp's gears until the answer comes. */
async function wish(page: Page, text: string, robot = 'kopp') {
	await page.evaluate(([t, r]) => void window.robi.wish(t, r), [text, robot]);
	await expect(page.getByTestId('thinking')).toBeVisible();
	await expect(page.getByTestId('thinking')).toHaveCount(0, { timeout: 20_000 });
}
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);
const objects = (page: Page, def: string) =>
	page.evaluate(
		(d) => [...window.robi.world.objects.values()].filter((o) => o.defId === d).length,
		def
	);
/** Every AI line on the screen was short enough, and spoken. */
function allSpoken(...expected: string[]) {
	expect([...lines.shown].sort()).toEqual(expected.toSorted());
	for (const line of lines.shown) {
		expect(line.length, line).toBeLessThanOrEqual(140);
		expect([...lines.spoken]).toContain(line);
	}
}

test('a treehouse with a pool and three slides is shown, built by all three robots, and gone in one ↶', async ({
	page
}) => {
	test.setTimeout(400_000);
	const errors = await open(page);
	await page.getByTestId('face-kopp').click();
	await page.getByTestId('wish').click();
	await expect(page.getByTestId('wish-card')).toContainText('Ütle suurele inimesele');
	await page.screenshot({ path: 'test-results/wish-card.png' });
	const slides = await objects(page, 'slide');
	const flowers = await objects(page, 'flower');
	await wish(page, WISH);
	await expect(page.getByTestId('wish-card')).toHaveCount(0);
	await expect(page.getByTestId('preview-ok')).toBeVisible();
	await expect(page.getByTestId('preview-turn')).toHaveCount(0);
	// It waits for the lines before it, and the next may be in the bubble already: look at all shown.
	await expect
		.poll(() => [...lines.shown], { timeout: 30_000 })
		.toContain(recorded('treehouse').say);
	await page.waitForTimeout(1200); // the camera moves over
	await page.screenshot({ path: 'test-results/wish-preview.png' });
	expect(await blocks(page)).toBe(0); // nothing before ✔

	await page.getByTestId('preview-ok').click();
	const jobs = await page.evaluate(() =>
		window.robi.world.robots.map((r) => [r.id, r.queue.find((j) => j.buildId)?.cap])
	);
	expect(jobs).toEqual([
		['kopp', 'build'],
		['tilk', 'plant'],
		['piilu', 'transport']
	]);
	const busy = () => page.evaluate(() => window.robi.world.robots.some((r) => r.queue.length));
	await expect.poll(() => objects(page, 'slide'), { timeout: 200_000 }).toBe(slides + 3);
	await page.waitForTimeout(1500);
	await page.screenshot({ path: 'test-results/wish-built.png' });
	await expect.poll(busy, { timeout: 180_000 }).toBe(false);
	expect(await blocks(page)).toBeGreaterThan(200);
	expect(await objects(page, 'flower')).toBeGreaterThan(flowers);

	await page.getByTestId('undo-button').click();
	await expect.poll(() => blocks(page)).toBe(0);
	expect(await objects(page, 'slide')).toBe(slides);
	expect(await objects(page, 'flower')).toBe(flowers);
	allSpoken(recorded('treehouse').say);
	expect(errors).toEqual([]);
});

test('a flying car: Kopp offers a rocket aloud, ✖ builds nothing and ✔ builds it', async ({
	page
}) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	const { say } = recorded('flying-car');
	const rockets = await objects(page, 'rocket');
	await wish(page, 'Ma tahan lendavat autot');
	await expect(page.getByTestId('bubble')).toContainText(say, { timeout: 15_000 });
	await page.screenshot({ path: 'test-results/wish-offer.png' });
	await page.getByTestId('preview-cancel').click();
	await expect(page.getByTestId('preview-ok')).toHaveCount(0);
	expect(await objects(page, 'rocket')).toBe(rockets);

	await wish(page, 'Ma tahan lendavat autot');
	await page.getByTestId('preview-ok').click();
	await expect.poll(() => objects(page, 'rocket'), { timeout: 120_000 }).toBe(rockets + 1);
	allSpoken(say);
	expect(errors).toEqual([]);
});

test('a robot answers a question in its own voice, and nothing is built', async ({ page }) => {
	test.setTimeout(120_000);
	const errors = await open(page);
	await page.evaluate(() => void window.robi.wish('Mis su lemmikvärv on?', 'tilk'));
	await expect(page.getByTestId('bubble')).toContainText(TALK, { timeout: 15_000 });
	await expect(page.getByTestId('preview-ok')).toHaveCount(0);
	allSpoken(TALK);
	expect(errors).toEqual([]);
});
