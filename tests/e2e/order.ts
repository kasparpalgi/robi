import type { Page } from '@playwright/test';

/** Gives a robot a job the way a child does: its face, the job, the thing, ✔. */
export async function order(page: Page, robot: string, job: string, thing?: string) {
	await page.getByTestId(`face-${robot}`).click();
	await page.getByTestId(`job-${job}`).click();
	if (thing) await page.getByTestId(`thing-${thing}`).click();
	await page.getByTestId('builder-ok').click();
}

/** Kopp builds it at the spot the game suggests. */
export async function build(page: Page, thing: string) {
	await order(page, 'kopp', 'build', thing);
	await page.getByTestId('preview-ok').click();
}
