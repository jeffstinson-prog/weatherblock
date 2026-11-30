// The ad landing pages on phones: one promise, one form, nothing that leads away.
// An ad click becomes a lead filed under that ad, with the click ID kept.
import { expect, test, type Page } from '@playwright/test';
import postgres from 'postgres';
import { expectAccessible, expectBigTapTargets, expectNoSideScroll, watchErrors } from './helpers';

const DB = process.env.DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:5432/wb_e2e';
const SLUGS = ['free-roof-inspection', 'roof-replacement', 'storm-damage', 'roof-repair'];

// The satellite picture comes from Google. Tests never call outside services, so a plain image stands in.
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name === 'desktop', 'phones only');
});

// Each test, on each phone, uses its own number: one number can only ask a few times a day.
const mobile = (testInfo: { project: { name: string } }, n: number) =>
  `910 555 ${testInfo.project.name === 'phone-320' ? '45' : '46'}${String(n).padStart(2, '0')}`;

async function pick(page: Page, query: string, option: RegExp) {
  await page.getByRole('combobox', { name: 'Address of the home' }).fill(query);
  await page.getByRole('option', { name: option }).click();
}

const noPriceOrSize = /\$\s?\d|\bsquares?\b|\bpitch\b|ballpark|per square/i;

for (const slug of SLUGS) {
  test(`${slug}: the form is on the first screen, and the page has one job`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/lp/${slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Kept out of search results: these pages are for people who clicked an ad.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    // No menu to wander off into. The header has the logo and a way to call.
    await expect(page.getByText('Menu', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('banner').getByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+19104441849');

    // The address field is on the first screen, with the button under it.
    const field = page.getByRole('combobox', { name: 'Address of the home' });
    await expect(field).toBeVisible();
    const box = (await field.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await expect(page.locator('#start').getByRole('button')).toBeVisible();

    // The next open times come from the calendar; the questions are help center answers.
    await expect(page.locator('[data-next-times]')).toHaveAttribute('data-state', 'ready');
    await expect(page.locator('.lp-faq details').first()).toBeVisible();
    await page.locator('.lp-faq summary').first().click();
    await expect(page.locator('.lp-faq details').first().locator('.lp-answer')).toBeVisible();

    // No price, no roof size, on any of them.
    expect(await page.locator('main').innerText()).not.toMatch(noPriceOrSize);
    await expectAccessible(page);
    await expectNoSideScroll(page);
    await expectBigTapTargets(page);
    expect(errors).toEqual([]);
  });
}

test('a landing page backs its promise with reviews that fit it and photos of a real job', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/lp/roof-repair/');
  // The repair page leads with the customer who had a leak.
  const said = page.locator('section', { has: page.getByRole('heading', { name: 'What customers say' }) });
  const quotes = said.locator('figure.quote');
  await expect(quotes).toHaveCount(3);
  await expect(quotes.first()).toContainText('My roof had a big leak in the living room');
  await expect(quotes.first()).toContainText('Google review');
  // Reading the rest opens Google in a new tab, so the form stays where it is.
  const link = said.getByRole('link', { name: /Read them on Google/ });
  await expect(link).toHaveAttribute('href', /^https:\/\/search\.google\.com\/local\/reviews\?placeid=/);
  await expect(link).toHaveAttribute('target', '_blank');

  // One job in two photos: the tear-off, then the new roof.
  const work = page.locator('section', { has: page.getByRole('heading', { name: 'One of our roofs' }) });
  const photos = work.getByRole('img');
  await expect(photos).toHaveCount(2);
  for (const photo of await photos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  await expect(work.getByText('The same house with its new roof.')).toBeVisible();

  // A page about new roofs leads with a customer who got one.
  await page.goto('/lp/roof-replacement/');
  await expect(page.locator('figure.quote').first()).toContainText('Amberlee P.');
  await expectAccessible(page);
  await expectNoSideScroll(page);
  expect(errors).toEqual([]);
});

test('an ad click becomes a lead, filed under the ad with its click ID', async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  const number = mobile(testInfo, 1);
  await page.route('**/api/estimate', (route) => route.fulfill({ json: { outOfArea: false, picture: PIXEL } }));
  // Google adds gclid to its ad links on its own. This one has no campaign tag at all.
  await page.goto('/lp/storm-damage/?gclid=TestClick-123_abc&utm_term=roof+repair+near+me');
  await expect(page.getByRole('heading', { name: 'Storm damage? Get your roof checked, free.', level: 1 })).toBeVisible();
  await expect(page.getByText("We can't promise what insurance will pay.")).toBeVisible();

  // The button is there from the start. Without an address it asks for one, and nothing else.
  const send = page.locator('#start').getByRole('button', { name: 'Get my free inspection' });
  await send.click();
  await expect(page.getByRole('alert')).toContainText('One thing to fix');
  await expect(page.getByRole('alert').getByRole('link')).toHaveText('Enter the street address, like 12 Ocean Blvd, Ocean Isle Beach.');
  await expect(page.getByLabel('Your name')).toHaveCount(0);

  await pick(page, 'Test Beach', /101 Test Beach/);
  await expect(page.getByRole('heading', { name: 'How can we reach you?' })).toBeVisible();
  await page.getByLabel('Your name').fill('Lee Landing');
  await page.getByLabel('Mobile number').fill(number);
  await expectAccessible(page);

  await page.evaluate(() => {
    (window as unknown as { lead: unknown }).lead = null;
    window.addEventListener('wb:lead', (e) => ((window as unknown as { lead: unknown }).lead = (e as CustomEvent).detail));
  });
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/estimate-requests'));
  await send.click();
  const reply = (await (await sent).json()) as { ref: string };

  // The thank-you stays in view, with the next step: pick a time.
  const thanks = page.getByRole('heading', { name: 'Thanks, Lee. Your request is in.' });
  await expect(thanks).toBeVisible();
  await expect(thanks).toBeInViewport();
  await expect(page.getByText(`One of us will call you within one business hour at (910) 555-${number.slice(-4)}.`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pick a time now' })).toBeVisible();
  // The page told anything listening that a lead came in (an ad platform's tag would listen).
  expect(await page.evaluate(() => (window as unknown as { lead: unknown }).lead)).toEqual({ kind: 'estimate_request' });
  expect(await page.locator('main').innerText()).not.toMatch(noPriceOrSize);
  await expectAccessible(page);
  await expectNoSideScroll(page);

  // Filed under Google ads, with the click ID, the search words and the page they landed on.
  const sql = postgres(DB);
  const [request] = await sql`select lead_source, utm from wb.estimate_requests where ref = ${reply.ref}`;
  await sql.end();
  expect(request!.lead_source).toBe('google_cpc');
  expect(request!.utm).toMatchObject({ gclid: 'TestClick-123_abc', term: 'roof repair near me', landing: '/lp/storm-damage/' });
  expect(errors).toEqual([]);
});

test('a tagged ad link files the lead under its campaign', async ({ page }, testInfo) => {
  await page.route('**/api/estimate', (route) => route.fulfill({ json: { outOfArea: false, picture: PIXEL } }));
  await page.goto('/lp/roof-replacement/?utm_source=facebook&utm_medium=paid_social&utm_campaign=roof-replacement&utm_content=video-1&fbclid=IwAR0test');
  await expect(page.getByRole('heading', { name: 'Need a new roof? Start with a free estimate.', level: 1 })).toBeVisible();
  await pick(page, 'Test Beach', /101 Test Beach/);
  await page.getByLabel('Your name').fill('Fran Facebook');
  await page.getByLabel('Mobile number').fill(mobile(testInfo, 2));
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/estimate-requests'));
  await page.locator('#start').getByRole('button', { name: 'Get my free estimate' }).click();
  const reply = (await (await sent).json()) as { ref: string };
  await expect(page.getByRole('heading', { name: 'Thanks, Fran. Your request is in.' })).toBeVisible();

  const sql = postgres(DB);
  const [request] = await sql`select lead_source, utm from wb.estimate_requests where ref = ${reply.ref}`;
  await sql.end();
  expect(request!.lead_source).toBe('facebook_paid_social');
  expect(request!.utm).toMatchObject({ source: 'facebook', medium: 'paid_social', campaign: 'roof-replacement', content: 'video-1', fbclid: 'IwAR0test', landing: '/lp/roof-replacement/' });
});

test('every button leads back to the form, and an open time starts a booking', async ({ page }) => {
  await page.goto('/lp/free-roof-inspection/');
  const field = page.getByRole('combobox', { name: 'Address of the home' });
  const bar = page.locator('[data-sticky-cta]');
  // The bar stays out of the way while the form is on screen.
  await expect(bar).not.toHaveAttribute('data-show', '');

  // Down the page, with the form out of sight, the bar offers the way back.
  await page.locator('#lp-why-h').scrollIntoViewIfNeeded();
  await expect(bar).toHaveAttribute('data-show', '');
  await expect(bar.getByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+19104441849');
  await bar.getByRole('link', { name: 'Get my free inspection' }).click();
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport();

  // The closing section does the same.
  await page.locator('.lp-close').scrollIntoViewIfNeeded();
  await page.locator('.lp-close').getByRole('link', { name: 'Get my free inspection' }).click();
  await expect(field).toBeFocused();

  // "Next open times" are real openings. Tapping one opens the booking form with it picked.
  const first = page.locator('[data-times-list] a').first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page).toHaveURL(/\/book\/$/);
  await expect(page.getByRole('heading', { name: 'Book a free inspection', level: 1 })).toBeVisible();
});

test('on a computer the headline and the form sit side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lp/roof-repair/');
  const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const field = (await page.getByRole('combobox', { name: 'Address of the home' }).boundingBox())!;
  expect(field.x).toBeGreaterThan(h1.x + h1.width - 1);
  expect(field.y + field.height).toBeLessThan(900);
  await expect(page.getByRole('banner').getByRole('link', { name: /\(910\) 444-1849/ })).toBeVisible();
  await expectAccessible(page);
  await expectNoSideScroll(page);
});
