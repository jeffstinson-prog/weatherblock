// The job photos and the review quotes in facts.yaml: real photos only, each
// one cleared and free of camera data; customers' words kept as they wrote them.
import { readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { facts } from '../../src/facts';
import { FactsError, parseFacts } from '../../src/facts/parse';
import { quotesFor } from '../../src/lib/reviews';
import { check } from '../../src/server/assistant/guard';
import { allowedFromKnowledge } from '../../src/server/assistant/knowledge';

const yamlText = readFileSync(new URL('../../facts.yaml', import.meta.url), 'utf8');
const folder = new URL('../../src/assets/work/', import.meta.url);
const onDisk = readdirSync(folder).sort();
const allowed = allowedFromKnowledge();

describe('job photos', () => {
  it('every photo in the facts has its file, and every file is in the facts', () => {
    expect(facts.photos.map((p) => p.file).sort()).toEqual(onDisk);
  });

  it('each one says who cleared it, what it shows, and nothing the rules forbid', () => {
    for (const photo of facts.photos) {
      expect(photo.homeownerOk, photo.file).not.toBe('');
      // Alt text describes the picture. It doesn't announce that it is one.
      expect(photo.alt, photo.file).not.toMatch(/^(photo|picture|image) of\b/i);
      expect(photo.alt.length, photo.file).toBeGreaterThanOrEqual(30);
      expect(photo.caption.length, photo.file).toBeLessThanOrEqual(70);
      expect(check(`${photo.alt} ${photo.caption}`, allowed, 'site'), photo.file).toEqual([]);
    }
  });

  it('no photo carries camera data: where and when it was taken stay private', async () => {
    for (const name of onDisk) {
      const meta = await sharp(new URL(name, folder).pathname).metadata();
      expect(meta.exif, name).toBeUndefined();
      expect(meta.xmp, name).toBeUndefined();
      expect(meta.iptc, name).toBeUndefined();
      // Big enough to stay sharp on a good phone screen.
      expect(meta.width, name).toBeGreaterThanOrEqual(1200);
    }
  });

  it('a job shown in two photos has one "during" and one "after"', () => {
    const jobs = [...new Set(facts.photos.filter((p) => p.job).map((p) => p.job))];
    expect(jobs.length).toBeGreaterThan(0);
    for (const job of jobs) {
      expect(facts.photos.filter((p) => p.job === job).map((p) => p.stage).sort()).toEqual(['after', 'during']);
    }
    // An "after" with no "during" is refused, with a reason a person can read.
    const lonely = yamlText.replace(/  - file: beach-house-tear-off\.jpg[\s\S]*?(?=  - file: beach-house-new-roof\.jpg)/, '');
    expect(() => parseFacts(lonely)).toThrow(FactsError);
    expect(() => parseFacts(lonely)).toThrow(/one during and one after/);
  });

  it('a photo nobody cleared cannot be added', () => {
    const noOk = yamlText.replace('    caption: A new roof on a new build.\n    homeownerOk: "2026-11-29: JT said to use the photos from our Google listing"\n', '    caption: A new roof on a new build.\n');
    expect(noOk).not.toBe(yamlText);
    expect(() => parseFacts(noOk)).toThrow(FactsError);
  });
});

describe('review quotes', () => {
  const quotes = facts.reviews.google.quotes;

  it('are there, with a first name and a last initial', () => {
    expect(quotes.length).toBeGreaterThanOrEqual(3);
    for (const q of quotes) {
      expect(q.name).toMatch(/^[A-Z][a-z]+ [A-Z]\.$|^[A-Z]\.$/);
      expect(q.stars).toBeGreaterThanOrEqual(1);
    }
  });

  it('keep the house rules: no price talk, no insurance promises, no dashes', () => {
    for (const q of quotes) {
      expect(check(q.text, allowed, 'site'), q.name).toEqual([]);
      // A customer's sentence about price is still a price claim on our site.
      expect(q.text, q.name).not.toMatch(/\$|\bprice[ds]?\b|\bcheap|\bafford|\bestimates?\b|\bdeductible|\binsurance\b/i);
    }
  });

  it('are whole sentences: they start with a capital and end where the customer ended', () => {
    for (const q of quotes) {
      expect(q.text, q.name).toMatch(/^[A-Z]/);
      expect(q.text, q.name).toMatch(/[.!?]$/);
      expect(q.text, q.name).not.toMatch(/\.\.\.|…/);
    }
  });

  it('the Google links go to Google, not back to our own site', () => {
    const g = facts.reviews.google;
    for (const url of [g.url, g.listingUrl, facts.pipeline.reviewUrl]) {
      expect(new URL(url).hostname).toMatch(/(^|\.)google\.com$/);
    }
    expect(g.url).toContain('/local/reviews?placeid=');
    expect(facts.pipeline.reviewUrl).toContain('/local/writereview?placeid=');
    // One listing: the same place in both links.
    expect(new URL(g.url).searchParams.get('placeid')).toBe(new URL(facts.pipeline.reviewUrl).searchParams.get('placeid'));
  });

  it('each page gets the quotes that fit it best, without repeats', () => {
    expect(quotesFor(null, 3).map((q) => q.name)).toEqual(quotes.slice(0, 3).map((q) => q.name));
    // The leak story leads on the repair page.
    expect(quotesFor('repair', 3)[0]!.text).toMatch(/leak/);
    for (const topic of ['replacement', 'repair', 'storm', 'inspection'] as const) {
      const picked = quotesFor(topic, 3);
      expect(picked).toHaveLength(3);
      expect(new Set(picked.map((q) => q.name)).size).toBe(3);
      // Quotes about the page's subject come before the ones that aren't.
      const onTopic = picked.map((q) => q.about.includes(topic));
      expect(onTopic.join()).not.toMatch(/false,true/);
    }
    expect(quotesFor('storm', 99)).toHaveLength(quotes.length);
  });
});
