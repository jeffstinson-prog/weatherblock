// The review quotes in facts.yaml, and which ones a page shows.
import { facts } from '../facts';

export type QuoteTopic = (typeof facts.reviews.google.quotes)[number]['about'][number];
export type ReviewQuote = (typeof facts.reviews.google.quotes)[number];

/**
 * Review quotes for a page: the ones about its subject first (a quote's first
 * subject counts most), then the rest in the order of the facts file.
 */
export function quotesFor(topic: QuoteTopic | null, count: number): ReviewQuote[] {
  const quotes = facts.reviews.google.quotes;
  if (!topic) return quotes.slice(0, count);
  const rank = (q: ReviewQuote) => {
    const i = q.about.indexOf(topic);
    return i === -1 ? 99 : i;
  };
  return quotes
    .map((q, i) => ({ q, i }))
    .sort((a, b) => rank(a.q) - rank(b.q) || a.i - b.i)
    .slice(0, count)
    .map((x) => x.q);
}
