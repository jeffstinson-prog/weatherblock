// Where a lead came from: campaign tags, ad click IDs, and the words the owners see.
import { describe, expect, it } from 'vitest';
import { CLICK_IDS, SOURCE_KEYS, sourceLabel, sourceLine } from '../../src/booking/sources';
import { leadSource } from '../../src/server/booking';

const from = (utm: Record<string, string>, more: Partial<{ heardAbout: string; viaAssistant: boolean }> = {}) =>
  leadSource({ heardAbout: more.heardAbout ?? '', referralCode: '', utm, viaAssistant: more.viaAssistant ?? false });

describe('where a lead came from', () => {
  it('a tagged link says it outright', () => {
    expect(from({ source: 'google', medium: 'cpc', campaign: 'storm-damage' })).toBe('google_cpc');
    expect(from({ source: 'Facebook', medium: 'Paid Social' })).toBe('facebook_paid_social');
  });

  it('an ad click with no tag still counts as that ad, not as an ordinary search', () => {
    // Google adds gclid (or gbraid / wbraid on iPhones) to its ad links on its own.
    expect(from({ gclid: 'Cj0KCQ-test', referrer: 'www.google.com' })).toBe('google_cpc');
    expect(from({ gbraid: '0AAAAA-test' })).toBe('google_cpc');
    expect(from({ wbraid: 'CjkKCQ-test' })).toBe('google_cpc');
    expect(from({ msclkid: 'abc123' })).toBe('bing_cpc');
    expect(from({ fbclid: 'IwAR0-test', referrer: 'l.facebook.com' })).toBe('facebook');
    // No tag and no click ID: a visit from Google is a search.
    expect(from({ referrer: 'www.google.com' })).toBe('search');
  });

  it('an ad keeps the credit when they book through the assistant or name something else', () => {
    expect(from({ gclid: 'x' }, { viaAssistant: true })).toBe('google_cpc');
    expect(from({ source: 'google', medium: 'cpc' }, { viaAssistant: true, heardAbout: 'neighbor' })).toBe('google_cpc');
    expect(from({}, { viaAssistant: true })).toBe('assistant');
    expect(from({}, { heardAbout: 'neighbor' })).toBe('said_neighbor');
    expect(from({})).toBe('direct');
  });

  it('keeps the campaign, the search words, the ad and the click ID', () => {
    for (const k of ['source', 'medium', 'campaign', 'term', 'content', 'referrer', 'landing']) expect(SOURCE_KEYS).toContain(k);
    for (const k of CLICK_IDS) expect(SOURCE_KEYS).toContain(k);
    expect(CLICK_IDS).toEqual(['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid']);
  });

  it('reads in plain words for the owners', () => {
    expect(sourceLabel('google_cpc')).toBe('Google ads');
    expect(sourceLabel('bing_cpc')).toBe('Microsoft ads');
    expect(sourceLabel('facebook_paid_social')).toBe('Facebook and Instagram ads');
    expect(sourceLine('google_cpc', { campaign: 'storm-damage', term: 'roof repair near me' })).toBe(
      'Google ads, campaign storm-damage, searched for roof repair near me',
    );
    expect(sourceLine('direct', {})).toBe('Straight to the website');
    expect(sourceLine('google_gbp', null)).toBe('Google Business Profile');
  });
});
