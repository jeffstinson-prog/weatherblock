// Where a lead came from, in words: the website (and what sent them there),
// or the team adding them by hand after a call, a walk-in or a referral.

/**
 * What we keep about how someone found us: the campaign tags on the link they followed
 * (utm_source and friends), the site they came from, the page they landed on, and the
 * click ID an ad platform adds to its links. The click ID is what lets a booked visit or
 * a won job be matched to the ad that brought it.
 */
export const CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid'] as const;
export const SOURCE_KEYS = ['source', 'medium', 'campaign', 'term', 'content', 'referrer', 'landing', ...CLICK_IDS] as const;

/** Leads the team adds by hand in the owner app. */
export const MANUAL_SOURCES = ['phone_call', 'walk_in', 'referral', 'door_knock', 'other'] as const;

const SOURCE_LABEL: Record<string, string> = {
  direct: 'Straight to the website',
  assistant: 'Website assistant',
  search: 'Search engines',
  social: 'Social media',
  google_gbp: 'Google Business Profile',
  google_cpc: 'Google ads',
  google_organic: 'Google search',
  bing_cpc: 'Microsoft ads',
  facebook: 'Facebook',
  facebook_cpc: 'Facebook ads',
  facebook_paid_social: 'Facebook and Instagram ads',
  instagram_paid_social: 'Instagram ads',
  meta_paid_social: 'Facebook and Instagram ads',
  nextdoor_paid_social: 'Nextdoor ads',
  referral: 'Referral',
  phone_call: 'Phone call',
  walk_in: 'Walk-in',
  door_knock: 'Door knock',
  other: 'Other',
};

/** Where a lead came from, in words. */
export function sourceLabel(s: string): string {
  if (SOURCE_LABEL[s]) return SOURCE_LABEL[s]!;
  if (s.startsWith('said_')) return `Said: ${s.slice(5).replace(/_/g, ' ')}`;
  if (s.startsWith('web_')) return `A link on ${s.slice(4)}`;
  if (s.startsWith('ref_')) return 'Referral code';
  return s.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * The same, with the campaign and the search words when an ad's link carried them:
 * "Google ads, campaign storm-damage, searched for roof repair near me".
 */
export function sourceLine(source: string, utm: Record<string, unknown> | null | undefined): string {
  const word = (k: string) => (typeof utm?.[k] === 'string' ? (utm[k] as string).trim() : '');
  const parts = [sourceLabel(source)];
  if (word('campaign')) parts.push(`campaign ${word('campaign')}`);
  if (word('term')) parts.push(`searched for ${word('term')}`);
  return parts.join(', ');
}
