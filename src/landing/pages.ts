// Landing pages for ads, at /lp/<slug>/. One page, one promise, one job: get the
// lead. Each page says what its ad says, in the same words, and only what
// facts.yaml backs up. The questions on each page are help center answers.
//
// To add a page: add an entry here. It gets the form, the open times, the
// reviews, the photos, the reasons, the questions and the closing section on its own. Point the ad at
// it with a campaign tag, like the `adLink` each page builds.
import type { IconName } from '../icons/data';
import { facts, has } from '../facts';
import type { QuoteTopic } from '../lib/reviews';

export interface LandingPoint {
  icon: IconName;
  title: string;
  text: string;
}

export interface LandingPage {
  slug: string;
  /** The browser tab and the link preview. */
  title: string;
  description: string;
  /** What the ad promised, in the same words. */
  headline: string;
  /** One or two short sentences under it. */
  lede: string;
  /** The button that sends the form. */
  cta: string;
  /** What we do about it, in a short line each. */
  points: LandingPoint[];
  /** A plain note under the reasons (storm damage: what we do and don't do about insurance). */
  note?: { title: string; lines: string[]; link?: { href: string; label: string } };
  /** Help answers shown as questions, by file name. Hidden or missing answers are skipped. */
  questions: string[];
  /** The campaign name for this page's ad link. */
  campaign: string;
  /** What the page is about, to pick the review quotes that fit it best. */
  about: QuoteTopic;
}

const { inspection, insuranceClaims, financing, business, serviceArea, contact } = facts;
const d = facts.derived;
const free = inspection.free;
const county = serviceArea.counties[0] ? `${serviceArea.counties[0]} County` : serviceArea.short;
const callback = d.estimateCallback;
const inspectionCta = free ? 'Get my free inspection' : 'Get my inspection';

// Reasons every page can give, each one only when its fact is set.
const byDrone: LandingPoint[] = inspection.byDrone
  ? [{ icon: 'drone', title: 'We inspect by drone', text: 'No foot traffic on your shingles until repairs or a replacement call for it.' }]
  : [];
const notHome: LandingPoint[] = inspection.homeNotRequired
  ? [{ icon: 'house', title: "You don't have to be home", text: `Pick a ${inspection.windowHours} hour window. Nobody has to be there for the inspection.` }]
  : [];
const inWriting: LandingPoint[] = inspection.deliverables
  ? [{ icon: 'file-text', title: `You get ${inspection.deliverables}`, text: free ? 'You see what we saw, and it costs you nothing.' : 'You see what we saw, in writing.' }]
  : [];
const calledBack: LandingPoint = { icon: 'phone-call', title: `A call ${callback}`, text: 'One of us calls you to set up a time.' };
const local: LandingPoint = {
  icon: 'map-pin',
  title: `Based in ${business.city}`,
  text: `${business.name} is owned by ${d.ownerNames}. We serve ${serviceArea.short}.`,
};
const financed: LandingPoint[] = has('financing.url')
  ? [{ icon: 'wallet', title: 'Financing', text: `See offers through ${financing.provider}, a third-party financing service. The lender sets approval, rates and terms.` }]
  : [];

const drone = inspection.byDrone ? ' by drone' : '';

export const landingPages: LandingPage[] = [
  {
    slug: 'free-roof-inspection',
    title: free ? 'Free roof inspection' : 'Roof inspection',
    description: `${free ? 'Free roof' : 'Roof'} inspection${drone} in ${serviceArea.short}. Start with your address and one of us calls you ${callback}.`,
    headline: `${free ? 'Free roof' : 'Roof'} inspection in ${county}`,
    lede: `We inspect your roof${drone}${inspection.deliverables ? `, and you get ${inspection.deliverables}` : ''}. Start with your address and one of us calls you ${callback}.`,
    cta: inspectionCta,
    points: [...byDrone, ...notHome, ...inWriting, calledBack, local],
    questions: ['cost', 'be-home', 'drone-or-walk', 'after-inspection'],
    campaign: 'roof-inspection',
    about: 'inspection',
  },
  {
    slug: 'roof-replacement',
    title: `New roof: ${d.estimateName.toLowerCase()}`,
    description: `Thinking about a new roof in ${serviceArea.short}? Start with your address and one of us calls you ${callback} to set up ${d.anEstimate}.`,
    headline: `Need a new roof? Start with ${d.anEstimate}.`,
    lede: `Enter your address and we find your roof from above. One of us calls you ${callback}, then you get your price in writing after ${d.anInspection}.`,
    cta: d.estimateCta,
    points: [calledBack, ...byDrone, ...inWriting, ...financed, local],
    questions: ['replacement-cost', 'repair-or-replace', 'financing', 'coastal-materials'],
    campaign: 'roof-replacement',
    about: 'replacement',
  },
  {
    slug: 'storm-damage',
    title: 'Storm damage roof inspection',
    description: `Storm damage in ${serviceArea.short}? We look over your whole roof${drone} and show you what we find. Start with your address.`,
    headline: `Storm damage? Get your roof checked${free ? ', free' : ''}.`,
    lede: `We look over your whole roof${drone} and show you what we find${inspection.deliverables ? `, with ${inspection.deliverables}` : ''}. Start with your address and one of us calls you ${callback}.`,
    cta: inspectionCta,
    points: [...byDrone, ...inWriting, calledBack, ...notHome, local],
    note: {
      title: 'Straight talk about insurance',
      lines: [`${insuranceClaims.weDo} ${insuranceClaims.youDo}`, "We can't promise what insurance will pay. That part is up to your insurance company."],
      link: { href: '/help/insurance-pay/', label: 'Will my insurance pay for my roof?' },
    },
    questions: ['storm-damage-signs', 'after-storm', 'insurance-pay', 'file-claim'],
    campaign: 'storm-damage',
    about: 'storm',
  },
  {
    slug: 'roof-repair',
    title: 'Roof repair',
    description: `Roof leak or missing shingles in ${serviceArea.short}? Start with your address and one of us calls you ${callback}.`,
    headline: `Roof leak or missing shingles? We'll take a look${free ? ', free' : ''}.`,
    lede: `Start with your address and one of us calls you ${callback}. Leaking right now? Call ${contact.phone}.`,
    cta: inspectionCta,
    points: [calledBack, ...byDrone, ...inWriting, ...notHome, local],
    questions: ['leak-now', 'repair-or-replace', 'cost', 'be-home'],
    campaign: 'roof-repair',
    about: 'repair',
  },
];

/** The link to give an ad, tagged so every lead from it shows where it came from. */
export function adLink(page: LandingPage, source: 'google' | 'facebook' = 'google'): string {
  const medium = source === 'google' ? 'cpc' : 'paid_social';
  return `https://${facts.web.domain}/lp/${page.slug}/?utm_source=${source}&utm_medium=${medium}&utm_campaign=${page.campaign}`;
}
