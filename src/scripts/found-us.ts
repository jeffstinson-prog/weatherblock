// Remembers how someone found us (an ad, a campaign tag, a referral code, or the
// site they came from) on their own device for 30 days, so a booking can say where
// it came from. No cookies. Nothing leaves the phone unless they book or ask for an estimate.
import { CLICK_IDS } from '../booking/sources';

try {
  const KEY = 'found-us-v1';
  const params = new URLSearchParams(location.search);
  const from = document.referrer ? new URL(document.referrer).host : '';
  const external = from !== '' && from !== location.host;
  // An ad platform adds its click ID to the link (Google: gclid). That counts as a tag too:
  // without it, someone who came from a Google ad would look like an ordinary search.
  const tagged = ['utm_source', 'utm_medium', 'utm_campaign', 'ref', ...CLICK_IDS].some((k) => params.has(k));
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { at: number } | null;
  const stale = !saved || Date.now() - saved.at > 30 * 86_400_000;
  if (tagged || (external && stale)) {
    const clean = (v: string | null, n = 60) => (v ?? '').replace(/[^\w .-]/g, '').slice(0, n);
    const clicks: Record<string, string> = {};
    for (const k of CLICK_IDS) {
      const v = clean(params.get(k), 200);
      if (v) clicks[k] = v;
    }
    localStorage.setItem(
      KEY,
      JSON.stringify({
        at: Date.now(),
        source: clean(params.get('utm_source')),
        medium: clean(params.get('utm_medium')),
        campaign: clean(params.get('utm_campaign')),
        // What they searched for and which ad they saw, when the ad's link says so.
        term: clean(params.get('utm_term'), 80),
        content: clean(params.get('utm_content'), 80),
        ref: (params.get('ref') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20),
        referrer: external ? clean(from, 100) : '',
        landing: location.pathname.replace(/[^\w./-]/g, '').slice(0, 100),
        ...clicks,
      }),
    );
  }
} catch {
  // Private browsing or storage turned off: fine.
}
