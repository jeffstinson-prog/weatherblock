import { expect, test } from '@playwright/test';
import { expectAccessible, expectBigTapTargets, expectNoSideScroll, watchErrors } from './helpers';

const pages = [
  '/',
  '/book/',
  '/services/',
  '/services/roof-replacement/',
  '/services/roof-repairs/',
  '/services/storm-damage/',
  '/services/drone-inspections/',
  '/help/',
  '/help/cost/',
  '/help/insurance-pay/',
  '/financing/',
  '/estimate/',
  '/estimate/book/',
  '/service-area/',
  '/about/',
  '/contact/',
  '/privacy/',
  '/terms/',
  '/text-messages/',
  '/accessibility/',
];

for (const path of pages) {
  test(`${path} works on a phone and passes accessibility checks`, async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expectNoSideScroll(page);
    await expectBigTapTargets(page);
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });
}

test('the home page shows our own job photos and what customers wrote', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');

  // A job in two photos, then three more. Each is a real picture with a description.
  const work = page.locator('section', { has: page.getByRole('heading', { name: 'A few of our roofs' }) });
  await expect(work.getByText('During', { exact: true })).toBeAttached();
  await expect(work.getByText('After', { exact: true })).toBeAttached();
  const photos = work.getByRole('img');
  await expect(photos).toHaveCount(5);
  for (const photo of await photos.all()) {
    // Photos load as they come into view, so the top of the page stays fast.
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect((await photo.getAttribute('alt'))!.length).toBeGreaterThan(30);
    // No wider than its frame, and not stretched.
    const fits = await photo.evaluate((img: HTMLImageElement) => {
      const box = img.getBoundingClientRect();
      return Math.abs(box.width / box.height - img.naturalWidth / img.naturalHeight) < 0.02 && box.right <= window.innerWidth;
    });
    expect(fits).toBe(true);
  }

  // Three reviews in the customers' own words, and the way to read the rest on Google.
  const said = page.locator('section', { has: page.getByRole('heading', { name: 'What customers say' }) });
  await expect(said.locator('figure.quote')).toHaveCount(3);
  await expect(said.locator('figure.quote').first()).toContainText('Amberlee P.');
  await expect(said.locator('figure.quote').first()).toContainText('Rated 5 out of 5.');
  await expect(said.getByRole('link', { name: 'Read them on Google' })).toHaveAttribute('href', /^https:\/\/search\.google\.com\/local\/reviews\?placeid=/);

  await expectNoSideScroll(page);
  await expectAccessible(page);
  expect(errors).toEqual([]);
});

test('the about page says who is behind the company in one sentence, and names nobody', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.locator('.who')).toContainText(
    'WeatherBlock Roofing is owned and operated by a respected local builder and development company with a combined 25 years of experience.',
  );
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/Coffey|Stinson|runs the crews/);
  expect(text).not.toMatch(/fortified/i);
  // The public record and the reviews to check for yourself are still there.
  await expect(page.getByRole('heading', { name: 'Check us yourself' })).toBeVisible();
  // The help answer and the ad landing pages say the same thing.
  await page.goto('/help/who-we-are/');
  await expect(page.locator('main')).toContainText('owned and operated by a respected local builder and development company');
  await page.goto('/lp/roof-repair/');
  await expect(page.locator('.lp-points')).toContainText('a combined 25 years of experience');
  expect(await page.locator('main').innerText()).not.toMatch(/Coffey|Stinson/);
});

test('menu opens and every link in it works', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone menu only');
  await page.goto('/');
  await page.getByText('Menu', { exact: true }).click();
  const links = page.locator('details.menu nav a');
  await expect(links.first()).toBeVisible();
  const hrefs = await links.evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).getAttribute('href')));
  for (const href of hrefs) {
    const res = await page.request.get(href!);
    expect(res.status(), href!).toBe(200);
  }
});

test('no broken internal links anywhere', async ({ page }) => {
  const seen = new Set<string>();
  const queue = ['/'];
  while (queue.length > 0) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    if (!(res.headers()['content-type'] ?? '').includes('text/html')) continue;
    const html = await res.text();
    for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
      const href = m[1]!;
      if (href.startsWith('/_astro/') || /\.(png|xml|txt|ico)$/.test(href)) continue;
      if (!seen.has(href)) queue.push(href);
    }
  }
  expect(seen.size).toBeGreaterThan(15);
});

test('help search finds answers as you type', async ({ page }) => {
  await page.goto('/help/');
  await page.getByLabel('Search the answers').fill('insurance');
  const results = page.locator('#help-results a');
  await expect(results.first()).toBeVisible();
  await expect(page.locator('#help-status')).toContainText('found');
  await page.getByLabel('Search the answers').fill('zzzzqqq');
  await expect(page.locator('#help-status')).toContainText('No answer matches');
});

test('call and text buttons dial the business number', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.getByRole('link', { name: /^Call/ }).first()).toHaveAttribute('href', 'tel:+19104441849');
  await expect(page.getByRole('link', { name: /^Text/ }).first()).toHaveAttribute('href', 'sms:+19104441849');
});

test('search engines are kept out until launch', async ({ page }) => {
  const robots = await (await page.request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /');
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('footer shows the legal name and the year', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText(`© ${new Date().getFullYear()} WeatherBlock Roofing Incorporated`);
});

test('home page has RoofingContractor structured data', async ({ page }) => {
  await page.goto('/');
  const json = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(json!);
  expect(data['@type']).toBe('RoofingContractor');
  expect(data.telephone).toBe('+19104441849');
  expect(data.aggregateRating).toBeUndefined();
  // The Google listing, so search engines know the site and the listing are one business.
  expect(data.sameAs).toEqual([expect.stringMatching(/^https:\/\/www\.google\.com\/maps\?cid=\d+$/)]);
});

test('the site stays light when the phone is set to dark mode', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto('/');
  const colors = await page.evaluate(() => ({
    page: getComputedStyle(document.documentElement).backgroundColor,
    text: getComputedStyle(document.body).color,
  }));
  expect(colors).toEqual({ page: 'rgb(250, 249, 246)', text: 'rgb(11, 37, 48)' });
  await context.close();
});

test('reduced motion is respected', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  const duration = await page.evaluate(() => getComputedStyle(document.querySelector('.btn')!).transitionDuration);
  expect(['0s', '1e-05s', '0.00001s']).toContain(duration);
  await context.close();
});
