// Every page of the built site keeps the house rules: no prices, no insurance
// promises, no claim handling, no deductible offers, no claims we can't back up.
// Run after a build (npm run build:test).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { facts } from '../../src/facts';
import { check } from '../../src/server/assistant/guard';
import { allowedFromKnowledge } from '../../src/server/assistant/knowledge';

const root = existsSync('dist/client') ? 'dist/client' : 'dist';

function pages(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pages(p);
    return name.endsWith('.html') ? [p] : [];
  });
}

function visibleText(html: string): string {
  return html
    .replace(/<head>[\s\S]*?<\/head>/i, ' ')
    .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|li|h[1-6]|dt|dd|td|th|figcaption|summary|button|label|legend)>/gi, '. ')
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\.\s*\./g, '.')
    .replace(/([?!:])\s*\./g, '$1')
    .replace(/\s+/g, ' ');
}

function assets(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return assets(p);
    return /\.(html|js|json|webmanifest)$/.test(name) ? [p] : [];
  });
}

describe('nothing a browser is sent carries the roof price', () => {
  // The price per square is in facts.yaml for the owners' ballpark. It must not ride along
  // in a page, in the data a page hands its scripts, or in a script.
  const files = assets(root).filter((f) => !f.includes('/data/outlines/'));
  it('found the pages and scripts', () => {
    expect(files.some((f) => f.endsWith('.js'))).toBe(true);
    expect(files.some((f) => f.endsWith('/estimate/index.html'))).toBe(true);
  });
  it('no price table, no price per square', () => {
    const table = /pricePerSquare|largeRoof|measuredRange|slopeFactor|per square \(100 square feet\)/;
    expect(files.filter((f) => table.test(readFileSync(f, 'utf8'))).map((f) => f.replace(root, ''))).toEqual([]);
  });
});

describe('the built site keeps the rules', () => {
  const files = pages(root);
  it('found the built pages', () => {
    expect(files.length).toBeGreaterThan(30);
  });
  const allowed = allowedFromKnowledge();
  for (const file of files) {
    it(file.replace(root, ''), () => {
      const problems = check(visibleText(readFileSync(file, 'utf8')), allowed, 'site').map((v) => `[${v.rule}] ${v.sentence}`);
      expect(problems).toEqual([]);
    });
  }
});

describe('a shared link shows the logo', () => {
  // iMessage, Facebook, LinkedIn and others show this picture with a link to any page.
  const html = pages(root).filter((f) => !f.includes('/app/'));
  it('every page names the share picture, its size and a large card', () => {
    expect(html.length).toBeGreaterThan(10);
    const missing = html.filter((f) => {
      const page = readFileSync(f, 'utf8');
      return !(
        /<meta property="og:image" content="https:\/\/[^"]+\/brand\/share\.png"/.test(page) &&
        page.includes('<meta property="og:image:width" content="1200"') &&
        page.includes('<meta property="og:image:height" content="630"') &&
        page.includes('<meta name="twitter:card" content="summary_large_image"')
      );
    });
    expect(missing.map((f) => f.replace(root, ''))).toEqual([]);
  });
  it('the picture is there, 1200 by 630', () => {
    const png = readFileSync(join(root, 'brand', 'share.png'));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});

describe('who is behind the company', () => {
  const rel = (f: string) => f.replace(root, '');
  it('the about page says it in the owners\' one sentence, and says nothing about FORTIFIED', () => {
    const about = visibleText(readFileSync(join(root, 'about', 'index.html'), 'utf8'));
    expect(facts.business.about).not.toBe('');
    expect(about).toContain(facts.business.about);
    expect(about).not.toMatch(/fortified/i);
  });
  it('the only person named anywhere is on the team list in the facts', () => {
    expect(facts.business.team.map((p) => p.name)).toEqual(['Justin Coffey']);
    // Nothing a browser is sent, page or script, carries the other owner's name.
    const sent = assets(root);
    expect(sent.length).toBeGreaterThan(40);
    expect(sent.filter((f) => /Stinson/.test(readFileSync(f, 'utf8'))).map(rel)).toEqual([]);
    // The one name there is shows only to a customer who has booked, on their private page.
    const naming = pages(root).filter((f) => /Coffey/.test(readFileSync(f, 'utf8')));
    expect(naming.map(rel)).toEqual(['/b/index.html']);
  });
  it('no page gets into roof grants or certifications', () => {
    // "Don't sign a completion certificate" (the door-to-door answer) is about a form, and stays.
    const topic = /fortified|\bgrants?\b|grant[- ]funded|certifi(ed|cations?)\b|strengthen your/i;
    const saying = pages(root).filter((f) => topic.test(visibleText(readFileSync(f, 'utf8'))));
    expect(saying.map(rel)).toEqual([]);
    expect(existsSync(join(root, 'help', 'grants', 'index.html'))).toBe(false);
    expect(existsSync(join(root, 'help', 'fortified', 'index.html'))).toBe(false);
  });
  it('the years of experience appear only as the facts state them', () => {
    const years = facts.business.experienceYears;
    expect(years).not.toBeNull();
    for (const file of pages(root)) {
      const text = visibleText(readFileSync(file, 'utf8'));
      for (const m of text.matchAll(/(\d+)\+? years of experience/g)) expect(`${rel(file)}: ${m[0]}`).toBe(`${rel(file)}: ${years} years of experience`);
      expect(text, rel(file)).not.toMatch(/years in business|in business (for|since)/i);
    }
  });
});

describe('job photos and review quotes on the built pages', () => {
  const decode = (t: string) => t.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const home = readFileSync(join(root, 'index.html'), 'utf8');
  const imgs = (html: string) => [...html.matchAll(/<div class="work-frame"[^>]*><picture[^>]*>([\s\S]*?)<\/picture>/g)].map((m) => m[1]!);

  it('the home page shows every photo in the facts, described, sized and loaded only when needed', () => {
    const shown = imgs(home);
    expect(shown).toHaveLength(facts.photos.length);
    for (const photo of facts.photos) {
      const picture = shown.find((p) => decode(p).includes(`alt="${photo.alt}"`));
      expect(picture, photo.file).toBeDefined();
      // A size on the tag keeps the page from jumping as the photo arrives.
      expect(picture).toMatch(/<img[^>]* width="\d+" height="\d+"/);
      expect(picture).toContain('loading="lazy"');
      expect(picture).toContain('type="image/avif"');
      if (photo.caption) expect(home).toContain(`>${photo.caption}</figcaption>`);
    }
  });

  it('every picture a page points at was built', () => {
    const files = new Set<string>();
    for (const file of pages(root)) {
      for (const picture of imgs(readFileSync(file, 'utf8'))) {
        for (const m of picture.matchAll(/\/_astro\/[\w.-]+\.(?:avif|jpg|png|webp)/g)) files.add(m[0]);
      }
    }
    expect(files.size).toBeGreaterThan(10);
    expect([...files].filter((f) => !existsSync(join(root, f)))).toEqual([]);
  });

  it('a quote on any page is the customer\'s words from the facts, unchanged, with their name', () => {
    const known = new Map(facts.reviews.google.quotes.map((q) => [q.text, q.name]));
    let seen = 0;
    for (const file of pages(root)) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/<figure class="quote"[^>]*>[\s\S]*?<blockquote[^>]*><p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>/g)) {
        seen += 1;
        expect(known.get(decode(m[1]!)), `${file}: ${m[1]}`).toBe(decode(m[2]!));
      }
    }
    // The home page and each ad landing page show three.
    expect(seen).toBeGreaterThanOrEqual(15);
  });

  it('"Read them on Google" opens Google, on every page that says it', () => {
    let seen = 0;
    for (const file of pages(root)) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/<a[^>]* href="([^"]+)"[^>]*>\s*Read them on Google/g)) {
        seen += 1;
        expect(decode(m[1]!), file).toBe(facts.reviews.google.url);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(6);
  });
});

describe('what the texts reviewers check', () => {
  // Twilio's campaign review reads the privacy page, the terms page and the opt-in.
  // A review that fails costs $15 and days, so these are checked on every build.
  const read = (path: string) => visibleText(readFileSync(join(root, path, 'index.html'), 'utf8'));
  const consent = `Text me about my inspection, my estimate and any roof work I go ahead with. ${facts.business.name} will send confirmations, reminders and updates, up to ${facts.texts.maxPerBooking} messages per booking. Message and data rates may apply. Reply STOP to opt out, HELP for help. Texting is optional.`;

  it('the privacy page gives the frequency and the rates, and shares no opt-in data with anyone', () => {
    const privacy = read('privacy');
    expect(privacy).toContain(`up to ${facts.texts.maxPerBooking} messages per booking`);
    expect(privacy).toContain('Message frequency varies.');
    expect(privacy).toContain('Message and data rates may apply.');
    expect(privacy).toContain('Reply STOP to any text to stop, or HELP for help.');
    expect(privacy).toContain('The list above excludes text message opt-in data and consent. We don\'t share them with any third party.');
    expect(privacy).toMatch(/We do not share, sell or rent your mobile number, your text message opt-in or your consent to receive texts to any third party or affiliate/);
    // No exception that reads as sharing: reviewers reject "except ..." next to opt-in data.
    expect(privacy).not.toMatch(/except the compan/i);
  });

  it('the terms page has what reviewers look for, and the opt-in words and screenshot once texts are on', () => {
    const terms = read('text-messages');
    expect(terms).toContain(`Up to ${facts.texts.maxPerBooking} messages per booking.`);
    for (const line of ['Message and data rates may apply.', 'Message frequency varies.', 'Carriers are not liable for delayed or undelivered messages.']) {
      expect(terms).toContain(line);
    }
    expect(terms).toMatch(/Reply STOP to stop getting texts\. Reply HELP for help\./);
    // The screenshot is served either way, ready for the review.
    const png = readFileSync(join(root, 'sms', 'opt-in.png'));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([780, 1578]);
    const html = readFileSync(join(root, 'text-messages', 'index.html'), 'utf8');
    if (facts.texts.on) {
      expect(terms).toContain(consent);
      expect(html).toMatch(/<img[^>]+src="\/sms\/opt-in\.png"[^>]+width="780"[^>]+height="1578"/);
    } else {
      // Email only: the page says so, and doesn't describe a checkbox nobody can see.
      expect(terms).toContain("We don't send automated texts right now.");
      expect(terms).not.toContain(consent);
      expect(html).not.toContain('/sms/opt-in.png');
    }
  });

  it('the booking form is handed the same words', () => {
    // Both pages get them from one function; the booking form's copy rides in the page it's built into.
    for (const page of ['book', join('estimate', 'book')]) {
      expect(readFileSync(join(root, page, 'index.html'), 'utf8'), page).toContain(consent);
    }
  });

  it('while texts are off, the site says so wherever texts come up, and offers none', () => {
    if (facts.texts.on) return;
    expect(read('privacy')).toContain("We don't send automated texts right now.");
    const answer = read(join('help', 'texts'));
    expect(answer).toContain('Not for now. We email your booking confirmation, a reminder the evening before, and any change to your time.');
    expect(answer).not.toContain('Only if you say yes on the booking form');
    // The booking form is told not to show the texts box.
    for (const page of ['book', join('estimate', 'book')]) {
      expect(readFileSync(join(root, page, 'index.html'), 'utf8'), page).toMatch(/textsOn&quot;:\[0,false\]/);
    }
  });
});

