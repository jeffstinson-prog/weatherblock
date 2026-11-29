// Links for ads. Each landing page has one job, and a link for Google and one
// for Facebook and Instagram, tagged so every lead shows which ad campaign
// brought it (Reports, and on each customer).
import { useState } from 'preact/hooks';
import Icon from '../icons/Icon';

export interface AdLink {
  title: string;
  headline: string;
  path: string;
  google: string;
  facebook: string;
}

export default function AdLinks(props: { links: AdLink[] }) {
  const [flash, setFlash] = useState('');

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFlash(`Copied the ${what}.`);
    } catch {
      setFlash("Couldn't copy on this phone. Press and hold the link to copy it.");
    }
  }

  return (
    <section class="owner-pad">
      <p class="back">
        <a href="#/more">
          <Icon name="chevron-left" size={18} />
          More
        </a>
      </p>
      <h1>Ad links</h1>
      <p class="muted">
        One page per ad, built to get the lead: the form is on the first screen and there's no menu to wander off into. Give an ad the link below as its web address. Every lead
        from it then shows its campaign in Reports and on the customer.
      </p>
      <p class="flash" role="status">
        {flash}
      </p>
      {props.links.length === 0 && <p class="muted">No landing pages yet.</p>}
      <ul class="reset-list ad-links">
        {props.links.map((l) => (
          <li key={l.path} class="card ad-link">
            <h2>{l.title}</h2>
            <p class="small muted">"{l.headline}"</p>
            <p>
              <a href={l.path} target="_blank" rel="noopener">
                See the page
                <span class="visually-hidden"> for {l.title} (opens in a new tab)</span>
              </a>
            </p>
            <dl class="ad-link-list">
              <dt>For Google ads</dt>
              <dd>
                <span class="ad-url">{l.google}</span>
                <button type="button" class="btn secondary small-btn" onClick={() => void copy(l.google, `Google link for ${l.title}`)}>
                  <Icon name="copy" size={16} />
                  Copy<span class="visually-hidden"> the Google link for {l.title}</span>
                </button>
              </dd>
              <dt>For Facebook and Instagram ads</dt>
              <dd>
                <span class="ad-url">{l.facebook}</span>
                <button type="button" class="btn secondary small-btn" onClick={() => void copy(l.facebook, `Facebook link for ${l.title}`)}>
                  <Icon name="copy" size={16} />
                  Copy<span class="visually-hidden"> the Facebook link for {l.title}</span>
                </button>
              </dd>
            </dl>
          </li>
        ))}
      </ul>
      <h2>Good to know</h2>
      <ul class="small">
        <li>Change the last word of a link (after utm_campaign=) to name a new campaign. Use letters, numbers and dashes.</li>
        <li>Google adds its own click number to every ad click. The site keeps it with the lead, so a Google ad is counted even without the tag.</li>
        <li>Match the ad to the page: say what the page's headline says. Leave out prices and anything about insurance paying.</li>
      </ul>
    </section>
  );
}
